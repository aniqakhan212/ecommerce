import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'node:crypto';
import { promisify } from 'node:util';
import { LessThan, Repository } from 'typeorm';
import { RefreshSessionEntity, UserEntity } from '../common/entities';

const scrypt = promisify(crypto.scrypt);
const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function publicUser(user: UserEntity) {
  const { passwordHash, ...rest } = user;
  return rest;
}

@Injectable()
export class AuthService {
  private readonly adminEmail: string;

  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
    @InjectRepository(RefreshSessionEntity)
    private readonly sessionsRepo: Repository<RefreshSessionEntity>,
    private readonly configService: ConfigService,
  ) {
    this.adminEmail = (this.configService.get<string>('ADMIN_EMAIL') || 'admin@shop.com')
      .trim()
      .toLowerCase();
  }

  private sha256(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${derived.toString('hex')}`;
  }

  async checkPassword(password: string, stored: string): Promise<boolean> {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const key = (await scrypt(password, salt, 64)) as Buffer;
    const expected = Buffer.from(hash, 'hex');
    return key.length === expected.length && crypto.timingSafeEqual(key, expected);
  }

  async createSession(userId: number): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();

    // Clean up expired sessions in PostgreSQL
    await this.sessionsRepo.delete({
      createdAt: LessThan(now - SESSION_MS),
    });

    const session = this.sessionsRepo.create({
      tokenHash: this.sha256(token),
      userId,
      createdAt: now,
    });
    await this.sessionsRepo.save(session);

    return token;
  }

  async signup(dto: { name: string; email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.usersRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('That email is already registered');
    }

    const passwordHash = await this.hashPassword(dto.password);
    const created = this.usersRepo.create({
      name: dto.name.trim(),
      email,
      role: email === this.adminEmail ? 'admin' : 'customer',
      passwordHash,
    });
    const savedUser = await this.usersRepo.save(created);
    const token = await this.createSession(savedUser.id);

    return {
      user: publicUser(savedUser),
      token,
    };
  }

  async login(dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersRepo.findOne({ where: { email } });
    if (!user || !(await this.checkPassword(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Wrong email or password');
    }

    const token = await this.createSession(user.id);
    return {
      user: publicUser(user),
      token,
    };
  }

  async logout(token: string | null): Promise<void> {
    if (!token) return;
    const tokenHash = this.sha256(token);
    await this.sessionsRepo.delete({ tokenHash });
  }

  async userFromToken(token: string | null): Promise<UserEntity | null> {
    if (!token) return null;
    const tokenHash = this.sha256(token);
    const session = await this.sessionsRepo.findOne({
      where: { tokenHash },
      relations: ['user'],
    });
    if (!session) return null;

    if (Date.now() - Number(session.createdAt) > SESSION_MS) {
      await this.sessionsRepo.delete({ id: session.id });
      return null;
    }

    return session.user || null;
  }
}
