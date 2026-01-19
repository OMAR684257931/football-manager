import { Process, Processor } from '@nestjs/bull';
import type { Job } from 'bull';
import { PrismaService } from '../prisma/prisma.service';
import { Position, Prisma } from '@prisma/client';

// Best Practice: Define constants for business logic configuration
const INITIAL_BUDGET = 5000000;
const SQUAD_COMPOSITION = [
  { count: 3, position: Position.GOALKEEPER },
  { count: 6, position: Position.DEFENDER },
  { count: 6, position: Position.MIDFIELDER },
  { count: 5, position: Position.ATTACKER },
];

@Processor('team-creation')
export class TeamProcessor {
  constructor(private readonly prisma: PrismaService) {}

  @Process('generate-squad')
  async handleSquadGeneration(job: Job<{ userId: number; email: string }>) {
    console.log(`Starting squad generation for User ${job.data.userId}...`);

    const { userId, email } = job.data;

    // 1. Generate the player data in memory
    const playersToCreate: Prisma.PlayerCreateWithoutTeamInput[] = [];

    for (const group of SQUAD_COMPOSITION) {
      for (let i = 0; i < group.count; i++) {
        playersToCreate.push(this.createRandomPlayer(group.position));
      }
    }

    try {
      // 2. Transactional Save: Ensures Team and Players are created together
      await this.prisma.team.create({
        data: {
          name: `${email.split('@')[0]}'s Team`,
          country: 'Unknown',
          budget: INITIAL_BUDGET, //
          userId: userId,
          players: {
            create: playersToCreate, // [cite: 12]
          },
        },
      });
      console.log(`Squad successfully created for User ${userId}`);
    } catch (error) {
      console.error(`Failed to create squad for User ${userId}`, error);
      // CRITICAL BEST PRACTICE: Throw the error so Bull knows to retry the job!
      throw error;
    }
  }

  // Helper: Generates random names and values
  private createRandomPlayer(
    position: Position,
  ): Prisma.PlayerCreateWithoutTeamInput {
    const firstNames = [
      'John',
      'Mike',
      'David',
      'Chris',
      'James',
      'Robert',
      'Messi',
      'Ronaldo',
    ];
    const lastNames = [
      'Smith',
      'Johnson',
      'Williams',
      'Brown',
      'Jones',
      'Garcia',
      'Miller',
    ];

    // Random Value between 100k and 1M
    const randomValue = Math.floor(Math.random() * 900000) + 100000;

    return {
      firstName: firstNames[Math.floor(Math.random() * firstNames.length)],
      lastName: lastNames[Math.floor(Math.random() * lastNames.length)],
      age: Math.floor(Math.random() * 15) + 18, // Age 18-33
      position: position,
      value: randomValue, // Prisma accepts numbers for Decimal fields
      askingPrice: null,
      isOnTransferList: false,
    };
  }
}
