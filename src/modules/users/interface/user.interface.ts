export interface User{
    u_id?: number
    username: string;
    email: string;
    password: string;
    otp?: number | null
    otp_expiry?: Date | null;
    isVerified: boolean;
    refreshToken?: string | null;
}