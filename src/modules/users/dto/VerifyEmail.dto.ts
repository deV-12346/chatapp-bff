import { Type } from "class-transformer";
import { IsEmail, IsNotEmpty, Length, MinLength } from "class-validator";


export class VerifyOtp {
    @IsEmail()
    @IsNotEmpty()
    email: string;
    
    @IsNotEmpty()
    @Type(()=>Number)
    otp: number;
}