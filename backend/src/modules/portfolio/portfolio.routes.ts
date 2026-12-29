import { Router } from 'express';
import { createPortfolioController } from './portfolio.controller.js';
import { StaticPortfolioRepository } from './portfolio.repository.js';
import type { PortfolioRepository } from './portfolio.repository.js';
import { PortfolioService } from './portfolio.service.js';

export function createPortfolioRouter(
  repository: PortfolioRepository = new StaticPortfolioRepository()
) {
  const router = Router();
  const controller = createPortfolioController(new PortfolioService(repository));

  router.get('/profile', controller.getProfile);
  router.get('/projects', controller.listProjects);
  router.get('/projects/:slug', controller.getProject);
  router.get('/skills', controller.listSkills);
  router.get('/experience', controller.listExperience);
  router.get('/education', controller.listEducation);
  router.get('/certifications', controller.listCertifications);

  return router;
}
