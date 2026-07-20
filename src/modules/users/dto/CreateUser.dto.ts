import { IsEmail,  IsNotEmpty,  IsString, IsStrongPassword, MaxLength, MinLength } from "class-validator";

export class CreateUserDto{
    @IsString()
    @MinLength(6)
    @MaxLength(10)
    @IsNotEmpty()
    username!: string;

    @IsEmail()
    @IsNotEmpty()
    email!: string;

    @IsStrongPassword()
    @IsString()
    @IsNotEmpty()
    password!:string;
}