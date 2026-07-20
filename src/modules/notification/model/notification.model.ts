import { AutoIncrement, BelongsTo, Column, DataType, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { UserModel } from "../../users/model/user.model";
import { MessageModel } from "../../chat/model/message.model";
import { ConverstionModel } from "../../chat/model/converstion.model";
export interface NotificationAttributes {
  id?: number;
  to_user_id: number;
  from_user_id: number;
  conversation_id: number;
  message_id: number;
  message_preview: string;
  is_read?: boolean;
  is_delivered?: boolean; 
}
@Table({ tableName: "notifications", timestamps: true, createdAt: "created_at", updatedAt: false })
export class NotificationModel extends Model<NotificationAttributes,Partial<NotificationAttributes>> {

  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
   declare id: number;

  @ForeignKey(() => UserModel)
  @Column({ type: DataType.INTEGER, allowNull: false })
  to_user_id!: number;

  @ForeignKey(() => UserModel)
  @Column({ type: DataType.INTEGER, allowNull: false })
  from_user_id!: number;

  @ForeignKey(() => ConverstionModel)
  @Column({ type: DataType.INTEGER, allowNull: false })
  conversation_id!: number;

  @ForeignKey(() => MessageModel)
  @Column({ type: DataType.INTEGER, allowNull: false })
  message_id!: number;

  @Column({ type: DataType.STRING(255) })
  message_preview!: string;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  is_read!: boolean;

  @Column({ type: DataType.BOOLEAN, defaultValue: false })
  is_delivered!: boolean;

  @BelongsTo(() => UserModel, "from_user_id")
  sender!: UserModel;
}