const express = require('express');
const nodemailer = require('nodemailer');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Endpoint for sending ONE email instantly (called in parallel from frontend)
app.post('/send-email', async (req, res) => {
    const { gmail_email, gmail_password, header_name, subject, message_body, recipients } = req.body;
    
    if (!gmail_email || !gmail_password || !recipients) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    
    const singleRecipient = recipients.trim();
    
    // Configure SMTP for Gmail (port 587 with STARTTLS - most compatible)
    const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,            // STARTTLS
        requireTLS: true,
        auth: { user: gmail_email, pass: gmail_password },
        connectionTimeout: 15000,
        socketTimeout: 20000,
        tls: { rejectUnauthorized: false }   // Termux sometimes has cert issues
    });
    
    try {
        // Verify SMTP connection (tests credentials)
        await transporter.verify();
        
        const mailOptions = {
            from: `"${header_name || 'Super Cash'}" <${gmail_email}>`,
            to: singleRecipient,
            subject: subject || 'No Subject',
            html: message_body ? message_body.replace(/\n/g, '<br>') : '',
            text: message_body || ''
        };
        
        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ Email sent to ${singleRecipient} - ${info.messageId}`);
        res.json({ success: true, results: [{ success: true, recipient: singleRecipient, messageId: info.messageId }] });
    } catch (error) {
        console.error(`❌ Failed to send to ${singleRecipient}:`, error.message);
        res.json({ success: false, results: [{ success: false, recipient: singleRecipient, error: error.message }] });
    }
});

app.get('/health', (req, res) => res.json({ status: 'OK' }));

app.listen(PORT, () => {
    console.log(`\n🚀 Super Cash Mailer running on http://localhost:${PORT}`);
    console.log(`📧 Make sure you use a Gmail APP PASSWORD (not your regular password).`);
    console.log(`⚠️  If you get timeout errors, your mobile network may block SMTP. Try WiFi or use a VPN.\n`);
});
