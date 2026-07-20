import { Table } from "sequelize-typescript";
import { AutoIncrement, Column, DataType, Model, PrimaryKey } from "sequelize-typescript";
import { User } from "../interface/user.interface";
export enum signin_types  {
    custom="custom",
    google="google"
}
export enum status_type {
    online='online',
    offline='offline'
}
@Table({
    tableName: "users",
    timestamps :true,
    createdAt: "created_at",
    updatedAt: "updated_at"
})
export class UserModel extends Model<UserModel , Partial<UserModel>>{
    @PrimaryKey
    @AutoIncrement
    @Column({
        type:DataType.INTEGER,
        field:"u_id",
    })
    u_id!: number;
    
    @Column({
        type:DataType.STRING,
        allowNull:false,
        field:'username',
        unique:true
    })
    username!: string;

    @Column({
        type:DataType.STRING,
        allowNull:false,
        field:'email',
        unique:true
    })
    email!: string;

    @Column({
        type:DataType.STRING,
        allowNull:true,
        field:'password',
    })
    password!: string | null;

    @Column({
        type:DataType.INTEGER,
        allowNull:true,
        field:'otp',
    })
    otp!: number | null;
    
    @Column({
        type:DataType.DATE,
        allowNull:true,
        field:'otp_expiry',
    })
    otp_expiry!: Date | null;

    @Column({
        type:DataType.BOOLEAN,
        defaultValue: false,
        field:'isverified',
    })
    isVerified!:boolean;

     @Column({
        type:DataType.STRING,
        allowNull:true,
        field:'refresh_token',
    })
    refreshToken!: string | null;
    
    @Column({
        type:DataType.ENUM(...Object.values(signin_types)),
        defaultValue:signin_types.custom,
        field:"provider"
    })
    provider!:signin_types;

    @Column({
        type:DataType.STRING,
        allowNull:true,
        field:'profile_picture',
    })
    profile_picture!:string | null;

    @Column({
        type:DataType.ENUM(...Object.values(status_type)),
        allowNull:false,
        field:"status",
        defaultValue:status_type.offline
    })
    status!:status_type;
    @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'last_seen',
    defaultValue: null
    })
    last_seen!: Date | null;
}
