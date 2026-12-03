import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'node:crypto';
import { promisify } from 'node:util';
import { Repository } from 'typeorm';
import {
  CartItemEntity,
  OrderEntity,
  ProductEntity,
  RefreshSessionEntity,
  ReviewEntity,
  UserEntity,
} from '../common/entities';

const scrypt = promisify(crypto.scrypt);

const SEED_PRODUCTS: Array<Omit<ProductEntity, 'id' | 'cartItems'>> = [
  { name: 'Wireless Headphones', price: 59.99, icon: '🎧', tag: 'Audio',    rating: 5, colors: ['#e0e7ff', '#c7d2fe'] },
  { name: 'Smart Watch',         price: 89.5,  icon: '⌚', tag: 'Wearable', rating: 4, colors: ['#fce7f3', '#fbcfe8'] },
  { name: 'Backpack',            price: 39,    icon: '🎒', tag: 'Bags',     rating: 4, colors: ['#dcfce7', '#bbf7d0'] },
  { name: 'Sunglasses',          price: 24.99, icon: '🕶️', tag: 'Style',    rating: 5, colors: ['#fef3c7', '#fde68a'] },
  { name: 'Running Shoes',       price: 74,    icon: '👟', tag: 'Sport',    rating: 5, colors: ['#ffe4e6', '#fecdd3'] },
  { name: 'Coffee Mug',          price: 12.5,  icon: '☕', tag: 'Home',     rating: 4, colors: ['#ede9fe', '#ddd6fe'] },
  { name: 'Desk Lamp',           price: 29.99, icon: '💡', tag: 'Home',     rating: 4, colors: ['#fef9c3', '#fef08a'] },
  { name: 'Bluetooth Speaker',   price: 45,    icon: '🔊', tag: 'Audio',    rating: 5, colors: ['#cffafe', '#a5f3fc'] },
];

const SEED_REVIEWS: Array<{ name: string; stars: number; text: string }> = [
  { name: 'Sara',  stars: 5, text: 'Fast delivery and great quality. Loved the headphones!' },
  { name: 'Ahmed', stars: 4, text: 'Good prices and easy checkout.' },
];

@Injectable()
export class StoreService implements OnModuleInit {
  private readonly logger = new Logger(StoreService.name);

  constructor(
    @InjectRepository(UserEntity)
    public readonly usersRepo: Repository<UserEntity>,
    @InjectRepository(ProductEntity)
    public readonly productsRepo: Repository<ProductEntity>,
    @InjectRepository(CartItemEntity)
    public readonly cartItemsRepo: Repository<CartItemEntity>,
    @InjectRepository(OrderEntity)
    public readonly ordersRepo: Repository<OrderEntity>,
    @InjectRepository(ReviewEntity)
    public readonly reviewsRepo: Repository<ReviewEntity>,
    @InjectRepository(RefreshSessionEntity)
    public readonly sessionsRepo: Repository<RefreshSessionEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedInitialData();
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${derived.toString('hex')}`;
  }

  async seedInitialData(): Promise<void> {
    // 1. Seed demo accounts if users table is empty
    const userCount = await this.usersRepo.count();
    if (userCount === 0) {
      const adminEmail = (process.env.ADMIN_EMAIL || 'admin@shop.com').trim().toLowerCase();
      const adminPasswordHash = await this.hashPassword('admin123');
      const demoPasswordHash = await this.hashPassword('secret1');

      await this.usersRepo.save([
        this.usersRepo.create({
          name: 'Store Admin',
          email: adminEmail,
          role: 'admin',
          passwordHash: adminPasswordHash,
        }),
        this.usersRepo.create({
          name: 'Demo Customer',
          email: 'demo@shop.com',
          role: 'customer',
          passwordHash: demoPasswordHash,
        }),
      ]);
      this.logger.log(`Seeded demo users (${adminEmail} / admin123, demo@shop.com / secret1)`);
    }

    // 2. Seed products if products table is empty
    const productCount = await this.productsRepo.count();
    if (productCount === 0) {
      await this.productsRepo.save(
        SEED_PRODUCTS.map((p) => this.productsRepo.create(p)),
      );
      this.logger.log(`Seeded ${SEED_PRODUCTS.length} initial products`);
    }

    // 3. Seed reviews if reviews table is empty
    const reviewCount = await this.reviewsRepo.count();
    if (reviewCount === 0) {
      await this.reviewsRepo.save(
        SEED_REVIEWS.map((r) =>
          this.reviewsRepo.create({
            userId: null,
            name: r.name,
            stars: r.stars,
            text: r.text,
          }),
        ),
      );
      this.logger.log(`Seeded ${SEED_REVIEWS.length} initial reviews`);
    }
  }
}
