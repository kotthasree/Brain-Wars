variable "region" {
  type    = string
  default = "ap-south-1"
}
variable "name" {
  type    = string
  default = "brain-wars"
}
variable "vpc_id" { type = string }
variable "public_subnet_ids" { type = list(string) }
variable "private_subnet_ids" { type = list(string) }
variable "frontend_origin" {
  type = string
  validation {
    condition     = can(regex("^https://[^/]+$", var.frontend_origin))
    error_message = "Use the exact HTTPS frontend origin with no trailing slash."
  }
}
variable "api_origin" {
  type = string
  validation {
    condition     = can(regex("^https://[^/]+$", var.api_origin))
    error_message = "Use the exact HTTPS API origin."
  }
}
variable "api_certificate_arn" { type = string }
variable "cognito_domain_prefix" { type = string }
variable "github_repository" {
  type        = string
  description = "owner/repository"
}
variable "github_oidc_provider_arn" {
  type        = string
  description = "Existing token.actions.githubusercontent.com IAM OIDC provider ARN"
}
variable "image_tag" {
  type    = string
  default = "bootstrap"
}
variable "desired_count" {
  type        = number
  default     = 0
  description = "Set to 1 after the first image is pushed, then reapply."
}
variable "allow_local_auth" {
  type    = bool
  default = false
}
