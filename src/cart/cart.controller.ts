import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Auth, CurrentUser } from '../common/decorators';
import { UserEntity } from '../common/entities';
import { CartService } from './cart.service';

export class AddCartItemDto {
  @IsInt()
  @Min(1)
  productId!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(99)
  qty?: number;
}

export class SetQtyDto {
  @IsInt()
  @Min(1)
  @Max(99)
  qty!: number;
}

@Controller('cart')
@Auth('auth')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  view(@CurrentUser() user: UserEntity) {
    return this.cartService.view(user.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  add(@CurrentUser() user: UserEntity, @Body() dto: AddCartItemDto) {
    return this.cartService.add(user.id, dto.productId, dto.qty ?? 1);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async clear(@CurrentUser() user: UserEntity) {
    await this.cartService.clear(user.id);
  }

  @Put(':productId')
  setQtyPut(
    @CurrentUser() user: UserEntity,
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: SetQtyDto,
  ) {
    return this.cartService.setQty(user.id, productId, dto.qty);
  }

  @Patch(':productId')
  setQtyPatch(
    @CurrentUser() user: UserEntity,
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: SetQtyDto,
  ) {
    return this.cartService.setQty(user.id, productId, dto.qty);
  }

  @Delete(':productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeItem(
    @CurrentUser() user: UserEntity,
    @Param('productId', ParseIntPipe) productId: number,
  ) {
    await this.cartService.removeItem(user.id, productId);
  }
}
