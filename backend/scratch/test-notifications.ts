import { NotificationService } from './src/services/notificationService';
import { db } from './src/db';

async function testNotifications() {
  console.log('--- Testing Notification Triggers ---');
  
  console.log('1. Checking Low Stock...');
  await NotificationService.checkLowStock();
  
  console.log('2. Checking Pending Approvals...');
  await NotificationService.checkPendingApprovals();
  
  console.log('3. Checking Unreceived Transfers...');
  await NotificationService.checkUnreceivedTransfers();
  
  console.log('--- Checking Created Notifications ---');
  const allNotifications = await db.query.notifications.findMany();
  console.log(`Found ${allNotifications.length} notifications.`);
  console.table(allNotifications.map(n => ({
    id: n.id,
    title: n.title,
    type: n.type,
    isRead: n.isRead
  })));
  
  process.exit(0);
}

testNotifications().catch(err => {
  console.error(err);
  process.exit(1);
});
