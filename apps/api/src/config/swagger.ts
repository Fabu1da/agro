import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Rwanda Farm Guide API',
      version: '1.0.0',
      description: 'Seasonal farming guidance API for Rwanda',
    },
    servers: [
      {
        url: 'http://localhost:3001',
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
            id: { type: 'string', format: 'uuid' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' },
            role: { type: 'string', enum: ['FARMER', 'ADMIN'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        FarmerProfile: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            region: { type: 'string' },
            district: { type: 'string' },
            sector: { type: 'string' },
            gpsLat: { type: 'number' },
            gpsLon: { type: 'number' },
            farmSizeHa: { type: 'number' },
            irrigationType: {
              type: 'string',
              enum: ['RAINFED', 'DRIP', 'SPRINKLER', 'RIVER', 'OTHER'],
            },
          },
        },
        Season: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            startMonthDay: { type: 'string', pattern: '^\\d{2}-\\d{2}$' },
            endMonthDay: { type: 'string', pattern: '^\\d{2}-\\d{2}$' },
          },
        },
        Crop: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            variety: { type: 'string' },
            daysToMaturity: { type: 'integer' },
          },
        },
        Recommendation: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            profileId: { type: 'string', format: 'uuid' },
            seasonId: { type: 'string', format: 'uuid' },
            topCrops: { type: 'array', items: { type: 'object' } },
            confidence: { type: 'number' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        TaskPlan: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            recommendationId: { type: 'string', format: 'uuid' },
            cropId: { type: 'string', format: 'uuid' },
            weekNumber: { type: 'integer' },
            taskName: { type: 'string' },
            instructions: { type: 'string' },
            dueDate: { type: 'string', format: 'date-time' },
          },
        },
        Advisory: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            type: {
              type: 'string',
              enum: ['PEST', 'DISEASE', 'BEST_PRACTICE'],
            },
            title: { type: 'string' },
            content: { type: 'string' },
            region: { type: 'string' },
            issuedAt: { type: 'string', format: 'date-time' },
            publishedAt: { type: 'string', format: 'date-time' },
          },
        },
        NotificationLog: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            channel: { type: 'string', enum: ['IN_APP', 'SMS'] },
            status: { type: 'string', enum: ['QUEUED', 'SENT', 'FAILED'] },
            message: { type: 'string' },
            scheduledFor: { type: 'string', format: 'date-time' },
            sentAt: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: { type: 'string' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
