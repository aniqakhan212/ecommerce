import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_MODE_KEY, AuthMode } from '../decorators';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const mode = this.reflector.getAllAndOverride<AuthMode | undefined>(
      AUTH_MODE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!mode) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authHeader: string = request.headers?.authorization || '';
    const match = /^Bearer (.+)$/.exec(authHeader);
    const token = match ? match[1] : null;

    request.token = token;
    request.user = await this.authService.userFromToken(token);

    if (mode === 'optionalAuth') {
      return true;
    }

    if (!request.user) {
      throw new UnauthorizedException(
        'Login required: send header Authorization: Bearer <token>',
      );
    }

    if (mode === 'admin' && request.user.role !== 'admin') {
      throw new ForbiddenException('Admin only');
    }

    return true;
  }
}
