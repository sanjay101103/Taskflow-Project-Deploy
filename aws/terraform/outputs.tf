output "instance_public_ip" {
  description = "Public IP of the EC2 app server"
  value       = aws_instance.app_server.public_ip
}

output "s3_bucket_name" {
  description = "Name of the S3 bucket used for task attachments"
  value       = aws_s3_bucket.attachments.bucket
}

output "frontend_url" {
  description = "URL to access the deployed frontend"
  value       = "http://${aws_instance.app_server.public_ip}"
}

output "backend_url" {
  description = "URL to access the deployed backend API"
  value       = "http://${aws_instance.app_server.public_ip}:5000/api"
}
