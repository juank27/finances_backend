import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SplitFlow API',
      version: '1.0.0',
      description: 'API para gestión de finanzas personales y gastos compartidos',
      contact: {
        name: 'SplitFlow Team',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            uid: { type: 'string' },
            displayName: { type: 'string' },
            email: { type: 'string' },
            photoURL: { type: 'string' },
            preferredCurrency: { type: 'string', enum: ['COP', 'USD', 'EUR'] },
            language: { type: 'string', enum: ['es', 'en'] },
            biometricEnabled: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Space: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            type: { type: 'string', enum: ['personal', 'couple', 'group'] },
            currency: { type: 'string', enum: ['COP', 'USD', 'EUR'] },
            createdBy: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            members: { type: 'array', items: { $ref: '#/components/schemas/SpaceMember' } },
          },
        },
        SpaceMember: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            spaceId: { type: 'string' },
            userId: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'editor', 'viewer'] },
            displayName: { type: 'string' },
            joinedAt: { type: 'string', format: 'date-time' },
          },
        },
        Expense: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            spaceId: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
            convertedAmount: { type: 'number' },
            description: { type: 'string' },
            categoryId: { type: 'string' },
            subcategoryId: { type: 'string' },
            date: { type: 'string', format: 'date-time' },
            paymentMethod: { type: 'string', enum: ['cash', 'card', 'transfer', 'other'] },
            type: { type: 'string', enum: ['personal', 'shared'] },
            paidBy: { type: 'string' },
            splitMethod: { type: 'string', enum: ['equal', 'percentage', 'fixed'] },
            splits: { type: 'object' },
            receiptURL: { type: 'string' },
            tags: { type: 'array', items: { type: 'string' } },
            isRecurring: { type: 'boolean' },
            recurrenceRule: { type: 'string' },
            createdBy: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Category: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            icon: { type: 'string' },
            color: { type: 'string' },
            isDefault: { type: 'boolean' },
            spaceId: { type: 'string' },
            subcategories: { type: 'array', items: { type: 'object' } },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Budget: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            spaceId: { type: 'string' },
            period: { type: 'string', enum: ['weekly', 'monthly', 'yearly'] },
            totalAmount: { type: 'number' },
            startDate: { type: 'string', format: 'date-time' },
            endDate: { type: 'string', format: 'date-time' },
            categoryBudgets: { type: 'object' },
            memberBudgets: { type: 'object' },
            alertThresholds: { type: 'array', items: { type: 'number' } },
            alertsSent: { type: 'array', items: { type: 'number' } },
            createdAt: { type: 'string', format: 'date-time' },
            spent: { type: 'number' },
            percentage: { type: 'number' },
          },
        },
        CreateSpaceDto: {
          type: 'object',
          required: ['name', 'type', 'currency'],
          properties: {
            name: { type: 'string' },
            type: { type: 'string', enum: ['personal', 'couple', 'group'] },
            currency: { type: 'string', enum: ['COP', 'USD', 'EUR'] },
            displayName: { type: 'string' },
          },
        },
        CreateExpenseDto: {
          type: 'object',
          required: ['spaceId', 'amount', 'currency', 'description', 'categoryId', 'date', 'paymentMethod', 'type', 'paidBy'],
          properties: {
            spaceId: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
            description: { type: 'string' },
            categoryId: { type: 'string' },
            subcategoryId: { type: 'string' },
            date: { type: 'string', format: 'date-time' },
            paymentMethod: { type: 'string', enum: ['cash', 'card', 'transfer', 'other'] },
            type: { type: 'string', enum: ['personal', 'shared'] },
            paidBy: { type: 'string' },
            splitMethod: { type: 'string', enum: ['equal', 'percentage', 'fixed'] },
            splits: { type: 'object' },
            receiptURL: { type: 'string' },
            tags: { type: 'array', items: { type: 'string' } },
            isRecurring: { type: 'boolean' },
            recurrenceRule: { type: 'string' },
          },
        },
        CreateBudgetDto: {
          type: 'object',
          required: ['spaceId', 'period', 'totalAmount', 'startDate', 'endDate'],
          properties: {
            spaceId: { type: 'string' },
            period: { type: 'string', enum: ['weekly', 'monthly', 'yearly'] },
            totalAmount: { type: 'number' },
            startDate: { type: 'string', format: 'date-time' },
            endDate: { type: 'string', format: 'date-time' },
            categoryBudgets: { type: 'object' },
            memberBudgets: { type: 'object' },
            alertThresholds: { type: 'array', items: { type: 'number' } },
          },
        },
        CreateCategoryDto: {
          type: 'object',
          required: ['name', 'icon', 'color'],
          properties: {
            name: { type: 'string' },
            icon: { type: 'string' },
            color: { type: 'string' },
            spaceId: { type: 'string' },
            subcategories: { type: 'array', items: { type: 'object' } },
          },
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'object' },
            message: { type: 'string' },
            error: { type: 'string' },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    tags: [
      { name: 'Auth', description: 'Endpoints de autenticación' },
      { name: 'Spaces', description: 'Gestión de espacios' },
      { name: 'Expenses', description: 'Gestión de gastos' },
      { name: 'Categories', description: 'Gestión de categorías' },
      { name: 'Budgets', description: 'Gestión de presupuestos' },
      { name: 'Notifications', description: 'Gestión de notificaciones' },
    ],
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

const swaggerSpec = swaggerJsdoc(options);

export { swaggerSpec, swaggerUi };
