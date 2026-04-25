/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Claim } from '../src/claims/schemas/claim.schema';

describe('Claims total amount integration test', () => {
  let app: INestApplication;

  const claimModelMock = {
    find: jest.fn(),
    findById: jest.fn(),
  };

  beforeEach(async () => {
    const claim = {
      _id: 'claim-id',
      title: 'Integration claim',
      description: 'Integration test description',
      status: 'Pending',
      totalAmount: 0,
      damages: [],
      save: jest.fn(),
    };

    claim.save.mockImplementation(() => claim);

    claimModelMock.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue([claim]),
      }),
    });

    claimModelMock.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(claim),
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getModelToken(Claim.name))
      .useValue(claimModelMock)
      .compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  it('should return a totalAmount equal to the sum of claim damages', async () => {
    await request(app.getHttpServer())
      .post('/claims/claim-id/damages')
      .send({
        part: 'Front bumper',
        severity: 'high',
        imageUrl: 'https://example.com/bumper.jpg',
        price: 450,
        score: 8,
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/claims/claim-id/damages')
      .send({
        part: 'Door',
        severity: 'mid',
        imageUrl: 'https://example.com/door.jpg',
        price: 150,
        score: 5,
      })
      .expect(201);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    const damagesTotal = response.body.damages.reduce(
      (total: number, damage: { price: number }) => total + damage.price,
      0,
    );

    expect(response.body.totalAmount).toBe(damagesTotal);
    expect(response.body.totalAmount).toBe(600);
  });
});
