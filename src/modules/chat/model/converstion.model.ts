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
import { ConversationParticipantModel } from './conversation_participant.model';
import { UserModel } from 'src/modules/users/model/user.model';

export enum Conversation_type {
  group = 'group',
  direct = 'direct',
}
export interface ConversationAttributes {
  conversation_id: number;
  conversation_type?: Conversation_type;
  group_id?: number;
  created_at?: Date;
  last_message: string;
  last_message_time:Date;
  last_message_sender_id:number
  updated_at?: Date;
}
@Table({
  tableName: 'conversation',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class ConverstionModel extends Model<ConversationAttributes,Partial<ConversationAttributes>> {
  @PrimaryKey
  @AutoIncrement
  @Column({
    type: DataType.INTEGER,
    field: 'conversation_id',
  })
  conversation_id!: number;
  @Column({
    type: DataType.ENUM(...Object.values(Conversation_type)),
    defaultValue: Conversation_type.direct,
    field: 'conversation_type',
  })
  conerstion_type!: Conversation_type;

  @ForeignKey(() => ConvoGroupModel)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    field: 'group_id',
  })
  group_id?: number | null;
  @HasMany(() => ConversationParticipantModel)
  participants!: ConversationParticipantModel[];
  @Column({
    type: DataType.TEXT,
    allowNull: true,
    field: 'last_message',
  })
  last_message?: string | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'last_message_time',
  })
  last_message_time?: Date | null;

  @ForeignKey(() => UserModel)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    field: 'last_message_sender_id',
  })
  last_message_sender_id?: number | null;

  @BelongsTo(() => UserModel, 'last_message_sender_id')
  last_message_sender?: UserModel;
}
