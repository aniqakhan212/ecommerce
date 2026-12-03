import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Auth, CurrentUser } from '../common/decorators';
import { UserEntity } from '../common/entities';
import { OrdersService } from './orders.service';

const ORDER_STATUSES = ['placed', 'shipped', 'delivered', 'cancelled'] as const;

export class ShippingDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  address!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsString()
  @Matches(/^[0-9+()\s-]{7,20}$/)
  phone!: string;
}

export class PlaceOrderDto {
  @IsObject()
  @ValidateNested()
  @Type(() => ShippingDto)
  shipping!: ShippingDto;

  @IsOptional()
  @IsIn(['cod', 'card'])
  payment?: 'cod' | 'card';
}

export class UpdateOrderStatusDto {
  @IsIn(ORDER_STATUSES)
  status!: (typeof ORDER_STATUSES)[number];
}

export class OrderQueryDto {
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: string;
}

@Controller('orders')
@Auth('auth')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  place(@CurrentUser() user: UserEntity, @Body() dto: PlaceOrderDto) {
    return this.ordersService.place(user, dto);
  }

  @Get()
  findAll(@CurrentUser() user: UserEntity, @Query() query: OrderQueryDto) {
    return this.ordersService.findAll(user, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.ordersService.findOne(user, id);
  }

  @Patch(':id')
  setStatus(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.setStatus(user, id, dto.status);
  }
}
