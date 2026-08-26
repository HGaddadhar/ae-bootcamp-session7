# ============================================================
# Dev Stack — calls the Slalom PE Lab ECS App golden-path module
# ============================================================

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Remote state is configured by CI with -backend-config so local validation
  # can continue to use -backend=false.
  #
  # backend "s3" {
  #   bucket  = "pe-labs-terraform-state"
  #   region  = "us-east-2"
  #   encrypt = true
  # }
}

provider "aws" {
  region = var.aws_region

  # Offline pull-request plans use mock credentials and skip AWS account
  # validation. Deployment plans use the OIDC credentials injected by CI.
  access_key                  = var.use_mock_credentials ? "mock-access-key" : null
  secret_key                  = var.use_mock_credentials ? "mock-secret-key" : null
  skip_credentials_validation = var.use_mock_credentials
  skip_metadata_api_check     = var.use_mock_credentials
  skip_region_validation      = var.use_mock_credentials
  skip_requesting_account_id  = var.use_mock_credentials
}

# ---------------------------------------------------------------
# Todo Service — provisioned via the Slalom PE Lab golden-path module
# Using local module copy (mirrors github.com/Slalom/slalom-terraform-pe-lab-ecs-app v1.0.4) to avoid codespace remote repo access issues. The module creates an ECS cluster, ALB, ECR repos, and all necessary IAM roles/policies, networking, and CloudWatch log groups.
# ---------------------------------------------------------------
module "todo_service" {
  source = "../../modules/todo-service"

  environment = "dev"

  # Networking — the module creates its own VPC, subnets, and NAT gateway.
  # Set create_networking = false and supply vpc_id / subnet IDs if you want
  # to reuse an existing VPC.
  create_networking  = var.create_networking
  vpc_id             = var.vpc_id
  private_subnet_ids = var.private_subnet_ids
  public_subnet_ids  = var.public_subnet_ids

  # CIDR that is allowed to reach the ALB on port 80.
  # For the lab, use the CIDR your instructor provides (never use 0.0.0.0/0).
  alb_ingress_cidr = var.alb_ingress_cidr

  # Container images — leave empty during Step 1 (ECR repos will be created
  # by the module; images are pushed in Step 3 by the build-and-push job).
  backend_image  = var.backend_image
  frontend_image = var.frontend_image

  desired_count         = 1
  cpu                   = 256
  memory                = 512
  log_retention_in_days = 7
  ecr_force_delete      = true # allow clean destroy in the lab
}

# ---------------------------------------------------------------
# Variables
# ---------------------------------------------------------------
variable "aws_region" {
  description = "AWS region to deploy into"
  type        = string
  default     = "us-east-2"
}

variable "use_mock_credentials" {
  description = "Use mock AWS credentials for offline Terraform validation"
  type        = bool
  default     = true
}

variable "alb_ingress_cidr" {
  description = "CIDR block allowed to reach the Application Load Balancer on port 80. Ask your instructor for the correct value."
  type        = string
}

variable "create_networking" {
  description = "Whether the module creates networking resources"
  type        = bool
  default     = true
}

variable "vpc_id" {
  description = "Existing VPC ID used when networking creation is disabled"
  type        = string
  default     = null
  nullable    = true
}

variable "private_subnet_ids" {
  description = "Existing private subnet IDs used when networking creation is disabled"
  type        = list(string)
  default     = []
}

variable "public_subnet_ids" {
  description = "Existing public subnet IDs used when networking creation is disabled"
  type        = list(string)
  default     = []
}

variable "backend_image" {
  description = "Docker image URI for the backend container. Leave empty to use the ECR repo managed by this module."
  type        = string
  default     = ""
}

variable "frontend_image" {
  description = "Docker image URI for the frontend nginx container. Leave empty to use the ECR repo managed by this module."
  type        = string
  default     = ""
}

# ---------------------------------------------------------------
# Outputs — forwarded from the module for use in CI and downstream steps
# ---------------------------------------------------------------
output "service_url" {
  description = "Load Balancer URL for the deployed todo-service"
  value       = module.todo_service.service_url
}

output "cluster_name" {
  description = "ECS cluster name"
  value       = module.todo_service.cluster_name
}

output "backend_ecr_repository_url" {
  description = "ECR URL for the backend image"
  value       = module.todo_service.backend_ecr_repository_url
}

output "frontend_ecr_repository_url" {
  description = "ECR URL for the frontend image"
  value       = module.todo_service.frontend_ecr_repository_url
}
