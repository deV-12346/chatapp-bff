import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  PrimaryKey,
  Table,
  Model
} from 'sequelize-typescript';
import { ConvoGroupModel } from './group.model';
import { UserModel } from 'src/modules/users/model/user.model';
import { ConverstionModel } from './converstion.model';

export enum MessageStatus {
  SENT = 'sent',
  DELIVERED = 'delivered',
  SEEN = 'seen',
}
export interface MessageAttributes {
  msg_id: number;
  sender_id: number;
  convo_id: number;
  parent_message_id?: number | null;
  isdeleted?: boolean;
  content: string;
  status?: MessageStatus;
  created_at?: Date;
  updated_at?: Date;
}
@Table({
  tableName: 'message',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class MessageModel extends Model<
  MessageAttributes,
  Partial<MessageAttributes>
> {

  @PrimaryKey
  @AutoIncrement
  @Column({
    type: DataType.INTEGER,
    field: 'msg_id',
  })
  msg_id!: number;

  @ForeignKey(() => UserModel)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'sender_id',
  })
  sender_id!: number;

  @ForeignKey(() => ConverstionModel)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'convo_id',
  })
  convo_id!: number;

  @ForeignKey(() => MessageModel)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    field: 'parent_message_id',
  })
  parent_message_id?: number | null;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: false,
    field: 'isdeleted',
  })
  isdeleted!: boolean;

  @Column({
    type: DataType.TEXT,
    allowNull: false,
    field: 'content',
  })
  content!: string;

  @Column({
    type: DataType.ENUM('sent', 'delivered', 'seen'),
    defaultValue: 'sent',
    field: 'status',
  })
  status!: MessageStatus;

  @BelongsTo(() => UserModel, 'sender_id')
  sender!: UserModel;

  @BelongsTo(() => ConverstionModel, 'convo_id')
  conversation!: ConverstionModel;

  @BelongsTo(() => MessageModel, 'parent_message_id')
  parentMessage?: MessageModel;
}
