import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { Position } from '@prisma/client';

// Helper to pause execution
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Football Manager System (Comprehensive Coverage)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let tokenUserA: string;
  let tokenUserB: string;
  let userA_Id: number;
  let userB_Id: number;
  let playerToSellId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = app.get(PrismaService);

    // CLEANUP: Start Fresh
    await prisma.player.deleteMany();
    await prisma.team.deleteMany();
    await prisma.user.deleteMany({
      where: { email: { in: ['managerA@test.com', 'managerB@test.com'] } },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  // ===========================================================================
  // 1. AUTHENTICATION & SETUP
  // ===========================================================================
  describe('1. Authentication Logic (Single Flow)', () => {
    it('Should FAIL registration if passwords mismatch', async () => {
      await request(app.getHttpServer())
        .post('/auth')
        .send({
          email: 'managerA@test.com',
          password: 'password123',
          confirmPassword: 'mismatch',
        })
        .expect(400); // Bad Request
    });

    it('Should Register User A successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth')
        .send({
          email: 'managerA@test.com',
          password: 'password123',
          confirmPassword: 'password123',
        })
        .expect(201);
      tokenUserA = res.body.access_token;
      const u = await prisma.user.findUnique({
        where: { email: 'managerA@test.com' },
      });
      userA_Id = u.id;
    });

    it('Should Register User B successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth')
        .send({
          email: 'managerB@test.com',
          password: 'password123',
          confirmPassword: 'password123',
        })
        .expect(201);
      tokenUserB = res.body.access_token;
      const u = await prisma.user.findUnique({
        where: { email: 'managerB@test.com' },
      });
      userB_Id = u.id;
    });

    it('Should Login User A (No confirmPassword needed)', async () => {
      await request(app.getHttpServer())
        .post('/auth')
        .send({
          email: 'managerA@test.com',
          password: 'password123',
        })
        .expect(201);
    });

    it('Should FAIL Login with wrong password', async () => {
      await request(app.getHttpServer())
        .post('/auth')
        .send({
          email: 'managerA@test.com',
          password: 'wrongpassword',
        })
        .expect(401); // Unauthorized
    });
  });

  // ===========================================================================
  // 2. TEAM GENERATION WAIT
  // ===========================================================================
  describe('2. Async Team Generation', () => {
    it('Should wait for background queue to create teams', async () => {
      let retries = 30;
      while (retries > 0) {
        const count = await prisma.team.count();
        if (count >= 2) break;
        await sleep(1000);
        retries--;
      }
      const count = await prisma.team.count();
      expect(count).toBeGreaterThanOrEqual(2);
    }, 35000);
  });

  // ===========================================================================
  // 3. SQUAD VALIDATION
  // ===========================================================================
  describe('3. Squad Composition Verification', () => {
    it('User A should have 20 players, $5M budget, and correct 3-6-6-5 layout', async () => {
      const res = await request(app.getHttpServer())
        .get('/team')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .expect(200);

      const players = res.body.players;
      expect(res.body.budget).toBe('5000000');
      expect(players).toHaveLength(20);

      // Verify Positions
      const gks = players.filter(
        (p) => p.position === Position.GOALKEEPER,
      ).length;
      const defs = players.filter(
        (p) => p.position === Position.DEFENDER,
      ).length;
      const mids = players.filter(
        (p) => p.position === Position.MIDFIELDER,
      ).length;
      const atts = players.filter(
        (p) => p.position === Position.ATTACKER,
      ).length;

      expect(gks).toBe(3);
      expect(defs).toBe(6);
      expect(mids).toBe(6);
      expect(atts).toBe(5);

      playerToSellId = players[0].id; // Pick first player to use in market tests
    });
  });

  // ===========================================================================
  // 4. MARKET OPERATIONS (Happy Path)
  // ===========================================================================
  describe('4. Market Operations (Add, Remove, Filter, Buy)', () => {
    const PRICE = 1000000;

    it('Should fail to sell a player verification owned by someone else', async () => {
      // User B tries to sell User A's player
      await request(app.getHttpServer())
        .post(`/market/sell/${playerToSellId}`)
        .set('Authorization', `Bearer ${tokenUserB}`) // Wrong Token
        .send({ askingPrice: PRICE })
        .expect(404); // Not found in your team
    });

    it('User A adds player to transfer list', async () => {
      await request(app.getHttpServer())
        .post(`/market/sell/${playerToSellId}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ askingPrice: PRICE })
        .expect(201);
    });

    it('User A removes player from transfer list (Requirement Check)', async () => {
      await request(app.getHttpServer())
        .delete(`/market/sell/${playerToSellId}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .expect(200);

      const p = await prisma.player.findUnique({
        where: { id: playerToSellId },
      });
      expect(p.isOnTransferList).toBe(false);
    });

    it('User A adds player again for sale', async () => {
      await request(app.getHttpServer())
        .post(`/market/sell/${playerToSellId}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ askingPrice: PRICE })
        .expect(201);
    });

    it('User B can filter market by price', async () => {
      const res = await request(app.getHttpServer())
        .get('/market')
        .set('Authorization', `Bearer ${tokenUserB}`)
        .query({ maxPrice: PRICE + 100 })
        .expect(200);

      const found = res.body.data.find((p) => p.id === playerToSellId);
      expect(found).toBeDefined();
    });

    it('User B buys the player (Transaction Check)', async () => {
      await request(app.getHttpServer())
        .post(`/market/buy/${playerToSellId}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .expect(201);

      // Verify Money Logic (95% rule)
      const teamB = await prisma.team.findUnique({
        where: { userId: userB_Id },
      });
      // Initial 5M - (1M * 0.95) = 4,050,000
      expect(Number(teamB.budget)).toBe(4050000);
    });
  });

  // ===========================================================================
  // 5. BUSINESS RULES & EDGE CASES (The "Invest" Section)
  // ===========================================================================
  describe('5. Strict Business Rules (Limits & Integrity)', () => {
    it('Should prevent buying own player', async () => {
      // User B now owns 'playerToSellId'. User B tries to buy it from themselves.
      // First, list it again
      await request(app.getHttpServer())
        .post(`/market/sell/${playerToSellId}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({ askingPrice: 100 })
        .expect(201);

      // Try to buy own player
      await request(app.getHttpServer())
        .post(`/market/buy/${playerToSellId}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .expect(400); // "You cannot buy your own player"
    });

    it('Should prevent buying if Buyer has 25 players (Max Limit)', async () => {
      // User B currently has 21 players (20 initial + 1 bought).
      // We manually add 4 dummy players to DB to reach 25.
      const teamB = await prisma.team.findUnique({
        where: { userId: userB_Id },
      });

      await prisma.player.createMany({
        data: Array(4).fill({
          firstName: 'Dummy',
          lastName: 'Player',
          age: 20,
          position: Position.ATTACKER,
          value: 1000,
          teamId: teamB.id,
        }),
      });

      // Now User B has 25 players.
      // User A lists a new player.
      const teamA = await prisma.team.findUnique({
        where: { userId: userA_Id },
      });
      const newPlayer = await prisma.player.findFirst({
        where: { teamId: teamA.id, isOnTransferList: false },
      });

      // List it
      await request(app.getHttpServer())
        .post(`/market/sell/${newPlayer.id}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ askingPrice: 100 })
        .expect(201);

      // User B tries to buy (Should Fail)
      const res = await request(app.getHttpServer())
        .post(`/market/buy/${newPlayer.id}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .expect(400);

      expect(res.body.message).toContain('limit'); // "Team is full"
    });

    it('Should prevent Selling if Seller has 15 players (Min Limit)', async () => {
      // User A has 19 players (20 initial - 1 sold).
      // We manually delete 4 players to drop them to 15.
      const teamA = await prisma.team.findUnique({
        where: { userId: userA_Id },
      });

      // Delete 4 players who are NOT on the transfer list
      const playersToDelete = await prisma.player.findMany({
        where: { teamId: teamA.id, isOnTransferList: false },
        take: 4,
      });
      await prisma.player.deleteMany({
        where: { id: { in: playersToDelete.map((p) => p.id) } },
      });

      // User A now has 15 players.
      // User A lists a player for sale (Listing is allowed, selling is blocked at transaction time)
      const playerToBlock = await prisma.player.findFirst({
        where: { teamId: teamA.id, isOnTransferList: false },
      });

      await request(app.getHttpServer())
        .post(`/market/sell/${playerToBlock.id}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ askingPrice: 100 })
        .expect(201);

      // User B (who we must first clear space for, since they have 25) tries to buy
      // Delete one dummy from User B so they have 24
      const teamB = await prisma.team.findUnique({
        where: { userId: userB_Id },
      });
      const dummy = await prisma.player.findFirst({
        where: { teamId: teamB.id, firstName: 'Dummy' },
      });
      await prisma.player.delete({ where: { id: dummy.id } });

      // Buy attempt
      const res = await request(app.getHttpServer())
        .post(`/market/buy/${playerToBlock.id}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .expect(400);

      // FIX: Changed expectation from 'Min 15' to '15 players' to match actual Service error message
      expect(res.body.message).toContain('15 players');
    });

    it('Should prevent buying if insufficient funds', async () => {
      // User B has budget ~4M. Try to buy player costing 100M.
      // List a player from User A
      const teamA = await prisma.team.findUnique({
        where: { userId: userA_Id },
      });
      // Restore User A count slightly just to allow selling
      await prisma.player.create({
        data: {
          firstName: 'Restore',
          lastName: 'P',
          age: 20,
          value: 100,
          teamId: teamA.id,
          // FIX: Added 'position' as it is required by Prisma Schema
          position: Position.GOALKEEPER,
        },
      });

      const expensivePlayer = await prisma.player.findFirst({
        where: { teamId: teamA.id, firstName: 'Restore' },
      });

      await request(app.getHttpServer())
        .post(`/market/sell/${expensivePlayer.id}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ askingPrice: 100000000 }) // 100 Million
        .expect(201);

      // User B tries to buy
      await request(app.getHttpServer())
        .post(`/market/buy/${expensivePlayer.id}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .expect(400); // Insufficient funds
    });
  });
});
