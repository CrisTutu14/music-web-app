<?php
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require 'vendor/autoload.php';

// Load environment variables from .env file
if (file_exists(__DIR__ . '/.env')) {
    $dotenv = Dotenv\Dotenv::createImmutable(__DIR__);
    $dotenv->load();
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $mail = new PHPMailer(true);
    
    try {
        $mail->isSMTP();
        //informatii adrese mail si port
        $mail->Host       = 'smtp.gmail.com';
        $mail->SMTPAuth   = true;
        $mail->Username   = $_ENV['MAIL_USERNAME'];
        $mail->Password   = $_ENV['MAIL_PASSWORD'];
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = 587;

        $mail->setFrom($_ENV['MAIL_FROM'], 'Music APP Support');
        
        $mail->addAddress($_ENV['MAIL_TO']); 
        //adauga adresa din forum ca adresa de reply
        $mail->addReplyTo($_POST['customer-email'], $_POST['customer-name']);

        $name = $_POST['customer-name'];
        $email = $_POST['customer-email'];
        $platform = $_POST['customer-platform'];
        
        $os = isset($_POST['operating-system-desktop']) ? $_POST['operating-system-desktop'] : $_POST['operating-system-mobile'];
        
        $browser = $_POST['browser'];
        $desc = $_POST['bug-desc'];

        $mail->isHTML(true);
        $mail->Subject = "New report from: $name";

        if (isset($_FILES['attachments'])) {
            foreach ($_FILES['attachments']['tmp_name'] as $index => $tmpName) {
                if ($_FILES['attachments']['error'][$index] === UPLOAD_ERR_OK) {
                    $fileName = $_FILES['attachments']['name'][$index];
                    $mail->addAttachment($tmpName, $fileName);
                }
            }
        }
        
        $mail->Body = "
            <h3>Ticket Details</h3>
            <p><strong>Name:</strong> $name</p>
            <p><strong>Email:</strong> $email</p>
            <p><strong>Platform:</strong> $platform</p>
            <p><strong>OS:</strong> $os</p>
            <p><strong>Browser:</strong> $browser</p>
            <hr>
            <p><strong>Issue description:</strong><br>$desc</p>
        ";

        $mail->send();
        header("Location: success.html");

    } catch (Exception $e) {
        echo "An error occured while trying to send the e-mail: {$mail->ErrorInfo}";
    }
} else {
    echo "Forbidden!";
}
?>