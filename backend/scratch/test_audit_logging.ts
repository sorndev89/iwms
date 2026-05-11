import { AuditService } from '../src/utils/audit';

async function testAudit() {
  const mockReq: any = {
    user: { id: 1 },
    ip: '127.0.0.1',
    headers: { 'user-agent': 'Test Agent' }
  };

  console.log('🧪 Testing Audit Logging...');

  try {
    // Test 1: Simple object
    console.log('\nTest 1: Simple object');
    await AuditService.log(mockReq, {
      action: 'test',
      tableName: 'test_table',
      description: 'Simple test log'
    });

    // Test 2: BigInt object
    console.log('\nTest 2: BigInt object');
    await AuditService.log(mockReq, {
      action: 'test_bigint',
      tableName: 'test_table',
      oldValues: { id: BigInt(123), name: 'Old' },
      newValues: { id: BigInt(123), name: 'New' },
      description: 'BigInt test log'
    });

    console.log('\n✅ Tests completed. Check console for Audit logs.');
  } catch (err) {
    console.error('❌ Test failed:', err);
  } finally {
    process.exit();
  }
}

testAudit();
