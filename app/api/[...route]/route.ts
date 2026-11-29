import { handle } from 'hono/vercel'
import { Hono } from 'hono'

import auth from '@/features/auth/server/route'
import members from '@/features/members/server/route'
import workspace from '@/features/workspaces/server/route'
import projects from '@/features/projects/server/route'
import uploads from '@/features/uploads/server/route'
import tasks from '@/features/tasks/server/route'
import comments from '@/features/comments/server/route'
import { registerOpenApiDocs } from '../openapi'

const app = new Hono().basePath('/api')
registerOpenApiDocs(app)

const routes = app
    .route('/auth', auth)
    .route('/members', members)
    .route('/workspaces', workspace)
    .route('/projects', projects)
    .route('/uploads', uploads)
    .route('/tasks', tasks)
    .route('/comments', comments)
export type AppType = typeof routes;

export const GET = handle(app)
export const POST = handle(app)
export const PUT = handle(app)
export const DELETE = handle(app)
export const PATCH = handle(app)