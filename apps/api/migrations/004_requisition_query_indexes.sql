-- 004: indexes for project-filtered requisition lists and open-cost reservations per task.

CREATE INDEX IF NOT EXISTS idx_req_project_created ON requisitions(project_id, created_at);
CREATE INDEX IF NOT EXISTS idx_req_task_status ON requisitions(task_id, status);
