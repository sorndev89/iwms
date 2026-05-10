import { db } from '../src/db';
import { materialRequisitions, projectJobs } from '../src/db/schema';

async function checkMRs() {
  const mrs = await db.select().from(materialRequisitions).limit(10);
  console.log('MRs:', mrs.map(m => ({ id: m.id, mrfNumber: m.mrfNumber, jobId: m.jobId })));
  
  const jobs = await db.select().from(projectJobs).limit(5);
  console.log('Project Jobs:', jobs.map(j => ({ id: j.id, name: j.name })));
  
  process.exit(0);
}
checkMRs();
