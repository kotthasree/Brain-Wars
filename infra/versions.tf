terraform {
  required_version = ">= 1.10.0"
  required_providers {
    aws    = { source = "hashicorp/aws", version = "~> 6.0" }
    random = { source = "hashicorp/random", version = "~> 3.7" }
  }
  # Configure an encrypted remote backend before production use; see DEPLOYMENT.md.
}
provider "aws" {
  region = var.region
  default_tags { tags = { Application = "BrainWars", ManagedBy = "Terraform" } }
}
data "aws_caller_identity" "current" {}
