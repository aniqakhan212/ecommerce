import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Unique,
} from 'typeorm';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 20, default: 'customer' })
  role!: 'customer' | 'admin';

  @Column({ type: 'text' })
  passwordHash!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @OneToMany(() => CartItemEntity, (item) => item.user)
  cartItems!: CartItemEntity[];

  @OneToMany(() => OrderEntity, (order) => order.user)
  orders!: OrderEntity[];

  @OneToMany(() => ReviewEntity, (review) => review.user)
  reviews!: ReviewEntity[];

  @OneToMany(() => RefreshSessionEntity, (session) => session.user)
  sessions!: RefreshSessionEntity[];
}

@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  price!: number;

  @Column({ type: 'varchar', length: 32 })
  icon!: string;

  @Column({ type: 'varchar', length: 64 })
  tag!: string;

  @Column({ type: 'int', default: 5 })
  rating!: number;

  @Column({ type: 'jsonb', default: ['#e0e7ff', '#c7d2fe'] })
  colors!: string[];

  @OneToMany(() => CartItemEntity, (item) => item.product)
  cartItems!: CartItemEntity[];
}

@Entity('cart_items')
@Unique(['userId', 'productId'])
export class CartItemEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  userId!: number;

  @Column({ type: 'int' })
  productId!: number;

  @Column({ type: 'int', default: 1 })
  qty!: number;

  @ManyToOne(() => UserEntity, (user) => user.cartItems, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: UserEntity;

  @ManyToOne(() => ProductEntity, (product) => product.cartItems, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product!: ProductEntity;
}

export interface OrderItemSnapshot {
  productId: number;
  name: string;
  price: number;
  qty: number;
  lineTotal: number;
}

export interface ShippingInfo {
  name: string;
  address: string;
  city: string;
  phone: string;
}

@Entity('orders')
export class OrderEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 32, unique: true })
  orderNo!: string;

  @Column({ type: 'int' })
  userId!: number;

  @Column({ type: 'jsonb' })
  items!: OrderItemSnapshot[];

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  total!: number;

  @Column({ type: 'jsonb' })
  shipping!: ShippingInfo;

  @Column({ type: 'varchar', length: 16, default: 'cod' })
  payment!: 'cod' | 'card';

  @Column({ type: 'varchar', length: 24, default: 'placed' })
  status!: 'placed' | 'shipped' | 'delivered' | 'cancelled';

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => UserEntity, (user) => user.orders, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: UserEntity;
}

@Entity('reviews')
export class ReviewEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int', nullable: true })
  userId!: number | null;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'int' })
  stars!: number;

  @Column({ type: 'text' })
  text!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => UserEntity, (user) => user.reviews, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'userId' })
  user!: UserEntity | null;
}

@Entity('refresh_sessions')
export class RefreshSessionEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 128, unique: true })
  tokenHash!: string;

  @Column({ type: 'int' })
  userId!: number;

  @Column({
    type: 'bigint',
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  createdAt!: number;

  @ManyToOne(() => UserEntity, (user) => user.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: UserEntity;
}
