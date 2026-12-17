output "frontend_environment" {
  value = {
    VITE_API_URL           = var.api_origin
    VITE_COGNITO_ISSUER    = "https://cognito-idp.${var.region}.amazonaws.com/${aws_cognito_user_pool.players.id}"
    VITE_COGNITO_CLIENT_ID = aws_cognito_user_pool_client.web.id
    VITE_COGNITO_DOMAIN    = "https://${var.cognito_domain_prefix}.auth.${var.region}.amazoncognito.com"
  }
}
output "alb_dns_name" { value = aws_lb.api.dns_name }
output "github_environment_variables" {
  value = {
    AWS_REGION          = var.region
    AWS_DEPLOY_ROLE_ARN = aws_iam_role.github.arn
    ECR_REPOSITORY      = aws_ecr_repository.api.name
    ECS_CLUSTER         = aws_ecs_cluster.api.name
    ECS_SERVICE         = aws_ecs_service.api.name
    ECS_TASK_FAMILY     = aws_ecs_task_definition.api.family
  }
}
