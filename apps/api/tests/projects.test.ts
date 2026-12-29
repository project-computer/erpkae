import { beforeEach, describe, expect, test } from 'bun:test';
import { db } from '../src/db';
import { createApp, type App } from '../src/app';
import type { Project } from '../src/types';
import { client, DEMO, resetDatabase } from './helpers';

const as = async (app: App, username: string) => {
  const api = client(app);
  await api.login(username);
  return api;
};

describe('projects', () => {
  let app: App;
  beforeEach(() => {
    resetDatabase();
    app = createApp();
  });

  test('everyone signed in can list them; only office and admin see budgets', async () => {
    for (const [role, username] of Object.entries(DEMO)) {
      const projects = (await (await as(app, username)).call<Project[]>('GET', '/api/projects')).body;
      expect(projects).toHaveLength(1);
      expect(projects[0]).toMatchObject({ id: 'p1', name: 'โครงการบ้านพักอาศัย A (บางนา)', totalDays: 90, remainingDays: 45 });
      expect(projects[0]!.tasks).toHaveLength(3);

      const foundation = projects[0]!.tasks[0]!;
      // remainingBudgetSatang is not a secret: it is what tells an engineer how much they may request.
      expect(foundation.remainingBudgetSatang).toBe(1_500_000);
      if (role === 'office' || role === 'admin') {
        expect(foundation).toMatchObject({ budgetSatang: 40_000_000, actualCostSatang: 38_500_000, progress: 100, durationDays: 15 });
      } else {
        expect(foundation).toMatchObject({ budgetSatang: null, actualCostSatang: null });
      }
    }
  });

  test('office can open a new project; it starts empty with no days yet', async () => {
    const office = await as(app, DEMO.office);
    const response = await office.call<Project>('POST', '/api/projects', { name: '  โครงการคอนโดพระราม 9  ' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: expect.stringMatching(/^p_[0-9a-f-]{36}$/),
      name: 'โครงการคอนโดพระราม 9',
      totalDays: 0,
      remainingDays: 0,
      tasks: [],
    });
    expect((await office.call<Project[]>('GET', '/api/projects')).body.map((project) => project.id)).toEqual([
      'p1',
      response.body.id,
    ]);
  });

  test('project names are unique', async () => {
    const office = await as(app, DEMO.office);
    const response = await office.call('POST', '/api/projects', { name: ' โครงการบ้านพักอาศัย A (บางนา) ' });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ message: 'มีชื่อโครงการนี้อยู่แล้ว' });

    // A name of only spaces is not a project name.
    expect((await office.call('POST', '/api/projects', { name: '   ' })).status).toBe(422);
  });

  test('only office creates projects and tasks', async () => {
    for (const username of [DEMO.engineer, DEMO.warehouse, DEMO.admin]) {
      const other = await as(app, username);
      expect((await other.call('POST', '/api/projects', { name: 'Nope' })).status).toBe(403);
      expect((await other.call('POST', '/api/projects/p1/tasks', { name: 'Nope', budgetSatang: 100 })).status).toBe(403);
    }
    expect((await client(app).call('POST', '/api/projects', { name: 'Nope' })).status).toBe(401);
  });

  test('a task adds its duration to the project', async () => {
    const office = await as(app, DEMO.office);
    const project = (await office.call<Project>('POST', '/api/projects', { name: 'New site' })).body;

    // 50,000 baht entered as 5,000,000 satang.
    const short = (await office.call<Project>('POST', `/api/projects/${project.id}/tasks`, { name: '1. Site prep', budgetSatang: 5_000_000 })).body;
    expect(short.tasks[0]).toMatchObject({ name: '1. Site prep', budgetSatang: 5_000_000, actualCostSatang: 0, progress: 0, durationDays: 15 });
    expect(short.totalDays).toBe(15);

    const long = (await office.call<Project>('POST', `/api/projects/${project.id}/tasks`, { name: '2. Structure', budgetSatang: 100, durationDays: 30 })).body;
    expect(long.tasks).toHaveLength(2);
    expect(long).toMatchObject({ totalDays: 45, remainingDays: 45 });

    expect((await office.call('POST', '/api/projects/p404/tasks', { name: 'x', budgetSatang: 100 })).status).toBe(404);
    expect((await office.call('POST', `/api/projects/${project.id}/tasks`, { name: 'x', budgetSatang: 0 })).status).toBe(422);
    // The old whole-baht field name is not accepted: callers must say the unit.
    expect((await office.call('POST', `/api/projects/${project.id}/tasks`, { name: 'x', budget: 50000 })).status).toBe(422);
    expect((await office.call('POST', `/api/projects/${project.id}/tasks`, { name: '   ', budgetSatang: 100 })).status).toBe(422);
    expect((await office.call('POST', `/api/projects/${project.id}/tasks`, { name: 'x', budgetSatang: 100, durationDays: 5000 })).status).toBe(422);
  });

  test('engineers report progress, which stays between 0 and 100', async () => {
    for (const username of [DEMO.warehouse, DEMO.office, DEMO.admin]) {
      expect((await (await as(app, username)).call('PATCH', '/api/tasks/t2/progress', { delta: 10 })).status).toBe(403);
    }
    const engineer = await as(app, DEMO.engineer);

    // t2 starts at 45%: +100 overshoots to 100, -100 from 0 stays at 0, and a plain step lands exactly.
    expect((await engineer.call('PATCH', '/api/tasks/t2/progress', { delta: 10 })).body).toMatchObject({ progress: 55 });
    expect((await engineer.call('PATCH', '/api/tasks/t2/progress', { delta: 100 })).body).toMatchObject({ progress: 100 });
    expect((await engineer.call('PATCH', '/api/tasks/t3/progress', { delta: -100 })).body).toMatchObject({ progress: 0 });
    expect((await engineer.call('PATCH', '/api/tasks/t2/progress', { delta: -500 })).status).toBe(422);
    expect((await engineer.call('PATCH', '/api/tasks/t404/progress', { delta: 1 })).status).toBe(404);
  });
});
