import { Inject } from "@nestjs/common"
import type{ Transporter } from "nodemailer"

export class NodeMailerService{
    constructor(
      @Inject('MAIL_TRANSPORTER') private readonly transporter: Transporter,
    ){}
    async sendOTP(email:string,otp:number){
        const response = await this.transporter.sendMail({
            to:email,
            subject:"Verify your account",
            html:`
            <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>Your OTP Code</h2>
           <p>Use the code below to verify your account:</p>
           <h1 style="color: #4F46E5; letter-spacing: 8px;">${otp}</h1>
           <p>This code expires in <strong>10 minutes</strong>.</p>
           </div>
         `
        })
        if(response){
            console.log('Mail sent successfully')
        }
        return response
    }
    async WelcomeMsg(email:string,username:string){
       const response = await this.transporter.sendMail({
        to:email,
        subject:"Welcome to Chat Application",
        html:`
        <!DOCTYPE html>
        <html>
        <body style="margin:0; padding:0; background-color:#f4f4f5; font-family: Arial, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 0;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:12px; overflow:hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                  
                  <!-- Header -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #4F46E5, #7C3AED); padding: 40px; text-align:center;">
                      <h1 style="color:#ffffff; margin:0; font-size:28px; letter-spacing:1px;">💬 ChatApp</h1>
                      <p style="color:#c7d2fe; margin:8px 0 0;">Connect. Talk. Share.</p>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding: 40px;">
                      <h2 style="color:#1f2937; margin:0 0 16px;">Welcome, ${username}! 🎉</h2>
                      <p style="color:#6b7280; font-size:15px; line-height:1.7; margin:0 0 24px;">
                        We're thrilled to have you on board. Your account is all set and ready to go.
                        Start chatting, connecting with friends, and exploring everything ChatApp has to offer.
                      </p>

                      <!-- Feature Cards -->
                      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                        <tr>
                          <td style="background:#f5f3ff; border-radius:8px; padding:16px; width:30%; text-align:center;">
                            <div style="font-size:24px;">💬</div>
                            <p style="color:#4F46E5; font-weight:bold; margin:8px 0 4px; font-size:13px;">Real-time Chat</p>
                            <p style="color:#6b7280; font-size:12px; margin:0;">Instant messaging</p>
                          </td>
                          <td style="width:4%;"></td>
                          <td style="background:#f5f3ff; border-radius:8px; padding:16px; width:30%; text-align:center;">
                            <div style="font-size:24px;">👥</div>
                            <p style="color:#4F46E5; font-weight:bold; margin:8px 0 4px; font-size:13px;">Group Chats</p>
                            <p style="color:#6b7280; font-size:12px; margin:0;">Chat with everyone</p>
                          </td>
                          <td style="width:4%;"></td>
                          <td style="background:#f5f3ff; border-radius:8px; padding:16px; width:30%; text-align:center;">
                            <div style="font-size:24px;">🔒</div>
                            <p style="color:#4F46E5; font-weight:bold; margin:8px 0 4px; font-size:13px;">Secure</p>
                            <p style="color:#6b7280; font-size:12px; margin:0;">End-to-end encrypted</p>
                          </td>
                        </tr>
                      </table>

                      <!-- CTA Button -->
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td align="center">
                            <a href="http://localhost:3000" 
                               style="background: linear-gradient(135deg, #4F46E5, #7C3AED); color:#ffffff; text-decoration:none; padding:14px 40px; border-radius:8px; font-size:15px; font-weight:bold; display:inline-block;">
                              🚀 Start Chatting
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="background:#f9fafb; padding:24px; text-align:center; border-top:1px solid #e5e7eb;">
                      <p style="color:#9ca3af; font-size:12px; margin:0;">
                        If you didn't create this account, please ignore this email.
                      </p>
                      <p style="color:#9ca3af; font-size:12px; margin:8px 0 0;">
                        © 2024 ChatApp. All rights reserved.
                      </p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>`
       })  
       return response
    }
}