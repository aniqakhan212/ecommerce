import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { Auth, CurrentToken, CurrentUser } from '../common/decorators';
import { UserEntity } from '../common/entities';
import { AuthService, publicUser } from './auth.service';

export class SignupDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  signup(@Body() dto: SignupDto) {
    return this.authService.signup(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('logout')
  @Auth('auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@CurrentToken() token: string | null) {
    await this.authService.logout(token);
  }

  @Get('me')
  @Auth('auth')
  me(@CurrentUser() user: UserEntity) {
    return publicUser(user);
  }
}
