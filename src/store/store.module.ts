import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CartItemEntity,
  OrderEntity,
  ProductEntity,
  RefreshSessionEntity,
  ReviewEntity,
  UserEntity,
} from '../common/entities';
import { StoreService } from './store.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      ProductEntity,
      CartItemEntity,
      OrderEntity,
      ReviewEntity,
      RefreshSessionEntity,
    ]),
  ],
  providers: [StoreService],
  exports: [StoreService, TypeOrmModule],
})
export class StoreModule {}
