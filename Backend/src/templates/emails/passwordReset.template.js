import { escapeHtml } from "../../utils/html.util.js";

export const passwordResetTemplate = (otp) => ({

    subject: "Reset your HireShala password",

    html: `
        <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">

            <h2 style="margin-bottom: 12px;">
                Password Reset Request
            </h2>

            <p>
                We received a request to reset your HireShala account password.
            </p>

            <p>
                Use the OTP below to continue:
            </p>

            <p style="
                font-size: 28px;
                font-weight: 700;
                letter-spacing: 4px;
                margin: 24px 0;
            ">
                ${escapeHtml(otp)}
            </p>

            <p>
                This OTP will expire in 5 minutes.
            </p>

            <p>
                If you did not request a password reset, you can safely ignore this email.
            </p>

            <br/>

            <p>
                Regards,<br/>
                Team HireShala
            </p>

        </div>
    `,


    text: `
        Your HireShala password reset OTP is ${otp}.
        This OTP will expire in 5 minutes.
    `

});


export default passwordResetTemplate;