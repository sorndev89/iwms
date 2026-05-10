import { Router } from 'express';
import { MaterialController } from '../controllers/master/materialController';
import { CategoryController } from '../controllers/master/categoryController';
import { UnitController } from '../controllers/master/unitController';
import { WarehouseController } from '../controllers/master/warehouseController';
import { LocationController } from '../controllers/master/locationController';
import { SupplierController } from '../controllers/master/supplierController';
import { CustomerController } from '../controllers/master/customerController';
import { JobController } from '../controllers/master/jobController';
import { AccountController } from '../controllers/master/accountController';
import { UserController } from '../controllers/master/userController';
import { RoleController } from '../controllers/master/roleController';
import { BranchController } from '../controllers/master/branchController';
import { validate } from '../middleware/validate';
import { checkPermission } from '../middleware/permission';
import { materialSchema } from '../schemas/master/materialSchema';
import { categorySchema } from '../schemas/master/categorySchema';
import { unitSchema } from '../schemas/master/unitSchema';
import { warehouseSchema } from '../schemas/master/warehouseSchema';
import { locationSchema } from '../schemas/master/locationSchema';
import { supplierSchema } from '../schemas/master/supplierSchema';
import { customerSchema } from '../schemas/master/customerSchema';
import { userSchema } from '../schemas/master/userSchema';
import { roleSchema } from '../schemas/master/roleSchema';
import { branchSchema } from '../schemas/master/branchSchema';

const router = Router();

// Materials
router.get('/materials', checkPermission('materials.view'), MaterialController.index);
router.get('/materials/:id', checkPermission('materials.view'), MaterialController.show);
router.post('/materials', checkPermission('materials.create'), validate(materialSchema), MaterialController.store);
router.post('/materials/import-batch', checkPermission('materials.create'), MaterialController.importBatch);
router.put('/materials/:id', checkPermission('materials.edit'), validate(materialSchema), MaterialController.update);
router.delete('/materials/:id', checkPermission('materials.delete'), MaterialController.destroy);
router.patch('/materials/:id/soft-delete', checkPermission('materials.delete'), MaterialController.softDelete);

// Categories
router.get('/categories', checkPermission('categories.view'), CategoryController.index);
router.get('/categories/:id', checkPermission('categories.view'), CategoryController.show);
router.post('/categories', checkPermission('categories.create'), validate(categorySchema), CategoryController.store);
router.put('/categories/:id', checkPermission('categories.edit'), validate(categorySchema), CategoryController.update);
router.delete('/categories/:id', checkPermission('categories.delete'), CategoryController.destroy);
router.patch('/categories/:id/soft-delete', checkPermission('categories.delete'), CategoryController.softDelete);

// Units
router.get('/units', checkPermission('units.view'), UnitController.index);
router.get('/units/:id', checkPermission('units.view'), UnitController.show);
router.post('/units', checkPermission('units.create'), validate(unitSchema), UnitController.store);
router.put('/units/:id', checkPermission('units.edit'), validate(unitSchema), UnitController.update);
router.delete('/units/:id', checkPermission('units.delete'), UnitController.destroy);
router.patch('/units/:id/soft-delete', checkPermission('units.delete'), UnitController.softDelete);

// Warehouses
router.get('/warehouses', checkPermission('warehouses.view'), WarehouseController.index);
router.get('/warehouses/:id', checkPermission('warehouses.view'), WarehouseController.show);
router.post('/warehouses', checkPermission('warehouses.create'), validate(warehouseSchema), WarehouseController.store);
router.put('/warehouses/:id', checkPermission('warehouses.edit'), validate(warehouseSchema), WarehouseController.update);
router.delete('/warehouses/:id', checkPermission('warehouses.delete'), WarehouseController.destroy);
router.patch('/warehouses/:id/soft-delete', checkPermission('warehouses.delete'), WarehouseController.softDelete);

// Locations
router.get('/locations', checkPermission('locations.view'), LocationController.index);
router.get('/locations/:id', checkPermission('locations.view'), LocationController.show);
router.post('/locations', checkPermission('locations.create'), validate(locationSchema), LocationController.store);
router.put('/locations/:id', checkPermission('locations.edit'), validate(locationSchema), LocationController.update);
router.delete('/locations/:id', checkPermission('locations.delete'), LocationController.destroy);
router.patch('/locations/:id/soft-delete', checkPermission('locations.delete'), LocationController.softDelete);

// Suppliers
router.get('/suppliers', checkPermission('suppliers.view'), SupplierController.index);
router.get('/suppliers/:id', checkPermission('suppliers.view'), SupplierController.show);
router.post('/suppliers', checkPermission('suppliers.create'), validate(supplierSchema), SupplierController.store);
router.put('/suppliers/:id', checkPermission('suppliers.edit'), validate(supplierSchema), SupplierController.update);
router.delete('/suppliers/:id', checkPermission('suppliers.delete'), SupplierController.destroy);
router.patch('/suppliers/:id/soft-delete', checkPermission('suppliers.delete'), SupplierController.softDelete);

// Customers
router.get('/customers', checkPermission('customers.view'), CustomerController.index);
router.get('/customers/:id', checkPermission('customers.view'), CustomerController.show);
router.post('/customers', checkPermission('customers.create'), validate(customerSchema), CustomerController.store);
router.put('/customers/:id', checkPermission('customers.edit'), validate(customerSchema), CustomerController.update);
router.delete('/customers/:id', checkPermission('customers.delete'), CustomerController.destroy);
router.patch('/customers/:id/soft-delete', checkPermission('customers.delete'), CustomerController.softDelete);

// Jobs
router.get('/jobs', checkPermission('jobs.view'), JobController.index);
router.get('/project-jobs', checkPermission('jobs.view'), JobController.index);
router.get('/jobs/:id', checkPermission('jobs.view'), JobController.show);
router.post('/jobs', checkPermission('jobs.create'), JobController.store);
router.put('/jobs/:id', checkPermission('jobs.edit'), JobController.update);
router.delete('/jobs/:id', checkPermission('jobs.delete'), JobController.destroy);
router.patch('/jobs/:id/soft-delete', checkPermission('jobs.delete'), JobController.softDelete);

// Accounts
router.get('/accounts', checkPermission('accounts.view'), AccountController.index);
router.get('/accounts/tree', checkPermission('accounts.view'), AccountController.tree);
router.get('/accounts/summary', checkPermission('accounts.view'), AccountController.summary);
router.get('/accounts/:id', checkPermission('accounts.view'), AccountController.show);
router.post('/accounts', checkPermission('accounts.create'), AccountController.store);
router.put('/accounts/:id', checkPermission('accounts.edit'), AccountController.update);
router.delete('/accounts/:id', checkPermission('accounts.delete'), AccountController.destroy);
router.patch('/accounts/:id/soft-delete', checkPermission('accounts.delete'), AccountController.softDelete);

// Users
router.get('/users', checkPermission('users.view'), UserController.index);
router.get('/users/:id', checkPermission('users.view'), UserController.show);
router.post('/users', checkPermission('users.create'), validate(userSchema), UserController.store);
router.put('/users/:id', checkPermission('users.edit'), validate(userSchema), UserController.update);
router.delete('/users/:id', checkPermission('users.delete'), UserController.destroy);
router.patch('/users/:id/soft-delete', checkPermission('users.delete'), UserController.softDelete);

// Roles
router.get('/roles', checkPermission('roles.view'), RoleController.index);
router.get('/roles/:id', checkPermission('roles.view'), RoleController.show);
router.post('/roles', checkPermission('roles.create'), validate(roleSchema), RoleController.store);
router.put('/roles/:id', checkPermission('roles.edit'), validate(roleSchema), RoleController.update);
router.delete('/roles/:id', checkPermission('roles.delete'), RoleController.destroy);
router.patch('/roles/:id/soft-delete', checkPermission('roles.delete'), RoleController.softDelete);

// Branches
router.get('/branches', checkPermission('branches.view'), BranchController.index);
router.get('/branches/:id', checkPermission('branches.view'), BranchController.show);
router.post('/branches', checkPermission('branches.create'), validate(branchSchema), BranchController.store);
router.put('/branches/:id', checkPermission('branches.edit'), validate(branchSchema), BranchController.update);
router.delete('/branches/:id', checkPermission('branches.delete'), BranchController.destroy);

export default router;
