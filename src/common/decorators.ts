import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';

export type AuthMode = 'auth' | 'admin' | 'optionalAuth';
export const AUTH_MODE_KEY = 'authMode';
export const Auth = (mode: AuthMode = 'auth') => SetMetadata(AUTH_MODE_KEY, mode);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user ?? null;
  },
);

export const CurrentToken = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.token ?? null;
  },
);
