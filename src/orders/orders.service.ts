import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartService } from '../cart/cart.service';
import { OrderEntity, ShippingInfo, UserEntity } from '../common/entities';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly ordersRepo: Repository<OrderEntity>,
    private readonly cartService: CartService,
  ) {}

  async place(
    user: UserEntity,
    dto: { shipping: ShippingInfo; payment?: 'cod' | 'card' },
  ): Promise<OrderEntity> {
    const cart = await this.cartService.view(user.id);
    if (!cart.items.length) {
      throw new BadRequestException('Your cart is empty');
    }

    const tempOrder = this.ordersRepo.create({
      orderNo: `ORD-TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      userId: user.id,
      items: cart.items.map(({ productId, name, price, qty, lineTotal }) => ({
        productId,
        name,
        price,
        qty,
        lineTotal,
      })),
      total: cart.total,
      shipping: dto.shipping,
      payment: dto.payment || 'cod',
      status: 'placed',
    });

    const saved = await this.ordersRepo.save(tempOrder);
    saved.orderNo = `ORD-${String(saved.id).padStart(6, '0')}`;
    const finalOrder = await this.ordersRepo.save(saved);

    await this.cartService.clear(user.id);
    return finalOrder;
  }

  async findAll(user: UserEntity, query: { status?: string } = {}) {
    const where: Record<string, any> = {};
    if (user.role !== 'admin') {
      where.userId = user.id;
    }
    if (query.status) {
      where.status = query.status;
    }
    return this.ordersRepo.find({
      where,
      order: { id: 'ASC' },
    });
  }

  async findOne(user: UserEntity, id: number): Promise<OrderEntity> {
    const order = await this.ordersRepo.findOne({ where: { id } });
    if (!order || (user.role !== 'admin' && order.userId !== user.id)) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  async setStatus(
    user: UserEntity,
    id: number,
    status: 'placed' | 'shipped' | 'delivered' | 'cancelled',
  ): Promise<OrderEntity> {
    const order = await this.findOne(user, id);

    if (user.role !== 'admin') {
      if (status !== 'cancelled') {
        throw new ForbiddenException('Customers can only cancel an order');
      }
      if (order.status !== 'placed') {
        throw new ConflictException('Only a placed order can be cancelled');
      }
    }

    order.status = status;
    return this.ordersRepo.save(order);
  }
}
