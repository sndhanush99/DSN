import type { RequestHandler } from 'express';
import { validateInput } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/api-response.js';
import {
  emptyQuerySchema, projectParamsSchema, profileSchema, projectsSchema,
  projectSchema, skillsSchema, experienceSchema, educationSchema,
  certificationsSchema
} from './portfolio.schema.js';
import type { PortfolioService } from './portfolio.service.js';

export function createPortfolioController(service: PortfolioService) {
  const getProfile: RequestHandler = async (req, res) => {
    validateInput(emptyQuerySchema, req.query);
    sendSuccess(res, profileSchema, await service.getProfile());
  };

  const listProjects: RequestHandler = async (req, res) => {
    validateInput(emptyQuerySchema, req.query);
    sendSuccess(res, projectsSchema, await service.listProjects());
  };

  const getProject: RequestHandler = async (req, res) => {
    validateInput(emptyQuerySchema, req.query);
    const { slug } = validateInput(projectParamsSchema, req.params);
    sendSuccess(res, projectSchema, await service.getProject(slug));
  };

  const listSkills: RequestHandler = async (req, res) => {
    validateInput(emptyQuerySchema, req.query);
    sendSuccess(res, skillsSchema, await service.listSkills());
  };

  const listExperience: RequestHandler = async (req, res) => {
    validateInput(emptyQuerySchema, req.query);
    sendSuccess(res, experienceSchema, await service.listExperience());
  };

  const listEducation: RequestHandler = async (req, res) => {
    validateInput(emptyQuerySchema, req.query);
    sendSuccess(res, educationSchema, await service.listEducation());
  };

  const listCertifications: RequestHandler = async (req, res) => {
    validateInput(emptyQuerySchema, req.query);
    sendSuccess(res, certificationsSchema, await service.listCertifications());
  };

  return {
    getProfile, listProjects, getProject, listSkills,
    listExperience, listEducation, listCertifications
  };
}
