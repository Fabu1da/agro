import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@rwandafarm.rw' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@rwandafarm.rw',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create test farmer
  const farmerPassword = await bcrypt.hash('farmer123', 10);
  const farmer = await prisma.user.upsert({
    where: { email: 'farmer@test.rw' },
    update: {},
    create: {
      name: 'Jean Pierre Habimana',
      email: 'farmer@test.rw',
      phone: '+250788000000',
      passwordHash: farmerPassword,
      role: 'FARMER',
    },
  });
  console.log('✅ Test farmer created:', farmer.email);

  // Create test investor
  const investorPassword = await bcrypt.hash('investor123', 10);
  const investor = await prisma.user.upsert({
    where: { email: 'investor@test.rw' },
    update: {},
    create: {
      name: 'Marie Claire Uwimana',
      email: 'investor@test.rw',
      phone: '+250788111111',
      passwordHash: investorPassword,
      role: 'INVESTOR',
    },
  });

  // Create investor profile
  await prisma.investorProfile.upsert({
    where: { userId: investor.id },
    update: {},
    create: {
      userId: investor.id,
      companyName: 'Rwanda Agricultural Investment Fund',
      contactPerson: 'Jean Baptiste',
      totalInvested: 1000000.0,
      investmentGoals:
        'Empower smallholder farmers with sustainable investment',
    },
  });
  console.log('✅ Test investor created:', investor.email);

  // Create seasons
  const seasonA = await prisma.season.upsert({
    where: { name: 'Season A' },
    update: {},
    create: {
      name: 'Season A',
      startMonthDay: '09-15',
      endMonthDay: '01-31',
    },
  });

  const seasonB = await prisma.season.upsert({
    where: { name: 'Season B' },
    update: {},
    create: {
      name: 'Season B',
      startMonthDay: '02-15',
      endMonthDay: '06-30',
    },
  });

  const seasonC = await prisma.season.upsert({
    where: { name: 'Season C' },
    update: {},
    create: {
      name: 'Season C',
      startMonthDay: '07-01',
      endMonthDay: '09-14',
    },
  });
  console.log('✅ Seasons created: Season A, Season B, Season C');

  // Create crops with minimum hectare requirements
  const crops = [
    {
      name: 'Maize',
      variety: 'Local',
      daysToMaturity: 120,
      minHaRequired: 0.25,
    },
    {
      name: 'Maize',
      variety: 'Hybrid',
      daysToMaturity: 100,
      minHaRequired: 0.25,
    },
    {
      name: 'Beans',
      variety: 'Climbing',
      daysToMaturity: 90,
      minHaRequired: 0.1,
    },
    { name: 'Beans', variety: 'Bush', daysToMaturity: 75, minHaRequired: 0.1 },
    { name: 'Rice', variety: 'Paddy', daysToMaturity: 140, minHaRequired: 0.5 },
    {
      name: 'Irish Potatoes',
      variety: 'Kinigi',
      daysToMaturity: 100,
      minHaRequired: 0.25,
    },
    {
      name: 'Irish Potatoes',
      variety: 'Kirundo',
      daysToMaturity: 110,
      minHaRequired: 0.25,
    },
    {
      name: 'Cassava',
      variety: 'TME 14',
      daysToMaturity: 270,
      minHaRequired: 0.25,
    },
    {
      name: 'Sweet Potatoes',
      variety: 'Nsasagatebo',
      daysToMaturity: 120,
      minHaRequired: 0.2,
    },
    {
      name: 'Sorghum',
      variety: 'Local',
      daysToMaturity: 110,
      minHaRequired: 0.25,
    },
    {
      name: 'Wheat',
      variety: 'Kenya',
      daysToMaturity: 100,
      minHaRequired: 0.5,
    },
    {
      name: 'Bananas',
      variety: 'Cooking',
      daysToMaturity: 365,
      minHaRequired: 0.1,
    },
  ];

  const createdCrops: Record<string, string> = {};
  for (const crop of crops) {
    const created = await prisma.crop.upsert({
      where: { name_variety: { name: crop.name, variety: crop.variety } },
      update: { minHaRequired: crop.minHaRequired },
      create: crop,
    });
    createdCrops[`${crop.name}-${crop.variety}`] = created.id;
  }
  console.log('✅ Crops created:', crops.length);

  // Create crop compatibility (intercropping relationships)
  const compatibilities = [
    // Maize + Beans is a classic intercrop in Rwanda
    {
      primary: 'Maize-Local',
      companion: 'Beans-Bush',
      benefit: 'Nitrogen fixation from beans benefits maize',
    },
    {
      primary: 'Maize-Hybrid',
      companion: 'Beans-Bush',
      benefit: 'Nitrogen fixation from beans benefits maize',
    },
    {
      primary: 'Maize-Local',
      companion: 'Beans-Climbing',
      benefit: 'Climbing beans can use maize stalks as support',
    },
    {
      primary: 'Maize-Hybrid',
      companion: 'Beans-Climbing',
      benefit: 'Climbing beans can use maize stalks as support',
    },
    // Cassava + Beans
    {
      primary: 'Cassava-TME 14',
      companion: 'Beans-Bush',
      benefit: 'Beans mature before cassava canopy closes',
    },
    // Bananas + Beans
    {
      primary: 'Bananas-Cooking',
      companion: 'Beans-Bush',
      benefit: 'Beans can grow in banana shade and fix nitrogen',
    },
    {
      primary: 'Bananas-Cooking',
      companion: 'Sweet Potatoes-Nsasagatebo',
      benefit: 'Sweet potatoes provide ground cover between banana plants',
    },
    // Sorghum + Beans
    {
      primary: 'Sorghum-Local',
      companion: 'Beans-Bush',
      benefit: 'Traditional intercrop with good spacing compatibility',
    },
  ];

  for (const compat of compatibilities) {
    const primaryId = createdCrops[compat.primary];
    const companionId = createdCrops[compat.companion];
    if (primaryId && companionId) {
      await prisma.cropCompatibility.upsert({
        where: {
          primaryCropId_companionCropId: {
            primaryCropId: primaryId,
            companionCropId: companionId,
          },
        },
        update: { benefit: compat.benefit },
        create: {
          primaryCropId: primaryId,
          companionCropId: companionId,
          benefit: compat.benefit,
        },
      });
    }
  }
  console.log('✅ Crop compatibilities created:', compatibilities.length);

  // Regions in Rwanda
  const regions = ['Kigali', 'Northern', 'Southern', 'Eastern', 'Western'];

  // Create crop rules for each region and season
  const cropRulesData = [
    // Season A - Main growing season (Sept-Jan)
    {
      season: seasonA.id,
      crop: 'Maize-Hybrid',
      regions: ['Kigali', 'Eastern', 'Southern'],
      risk: 'LOW',
      notes: 'Optimal planting time. Good rainfall expected.',
    },
    {
      season: seasonA.id,
      crop: 'Beans-Climbing',
      regions: ['Northern', 'Western'],
      risk: 'LOW',
      notes: 'Ideal for highlands. Support structures needed.',
    },
    {
      season: seasonA.id,
      crop: 'Beans-Bush',
      regions: ['Kigali', 'Eastern', 'Southern'],
      risk: 'LOW',
      notes: 'Quick harvest, good for rotation.',
    },
    {
      season: seasonA.id,
      crop: 'Irish Potatoes-Kinigi',
      regions: ['Northern'],
      risk: 'LOW',
      notes: 'Best performance in volcanic soils.',
    },
    {
      season: seasonA.id,
      crop: 'Rice-Paddy',
      regions: ['Eastern', 'Southern'],
      risk: 'MEDIUM',
      notes: 'Requires marshland or irrigation.',
    },
    {
      season: seasonA.id,
      crop: 'Sorghum-Local',
      regions: ['Eastern'],
      risk: 'LOW',
      notes: 'Drought tolerant, good for drier areas.',
    },

    // Season B - Secondary season (Feb-Jun)
    {
      season: seasonB.id,
      crop: 'Maize-Local',
      regions: ['Kigali', 'Eastern', 'Southern'],
      risk: 'MEDIUM',
      notes: 'Possible dry spell mid-season.',
    },
    {
      season: seasonB.id,
      crop: 'Beans-Bush',
      regions: ['Kigali', 'Northern', 'Southern'],
      risk: 'LOW',
      notes: 'Good performance expected.',
    },
    {
      season: seasonB.id,
      crop: 'Irish Potatoes-Kirundo',
      regions: ['Northern', 'Western'],
      risk: 'LOW',
      notes: 'Late season variety works well.',
    },
    {
      season: seasonB.id,
      crop: 'Sweet Potatoes-Nsasagatebo',
      regions: ['Eastern', 'Southern'],
      risk: 'LOW',
      notes: 'Tolerates variable rainfall.',
    },
    {
      season: seasonB.id,
      crop: 'Wheat-Kenya',
      regions: ['Northern'],
      risk: 'MEDIUM',
      notes: 'Highland areas only. Watch for rust.',
    },

    // Season C - Dry season (Jul-Sept)
    {
      season: seasonC.id,
      crop: 'Cassava-TME 14',
      regions: ['Eastern', 'Southern'],
      risk: 'LOW',
      notes: 'Drought tolerant. Long term investment.',
    },
    {
      season: seasonC.id,
      crop: 'Sweet Potatoes-Nsasagatebo',
      regions: ['Kigali', 'Eastern'],
      risk: 'MEDIUM',
      notes: 'Irrigation may be needed.',
    },
    {
      season: seasonC.id,
      crop: 'Beans-Bush',
      regions: ['Western'],
      risk: 'MEDIUM',
      notes: 'Highland areas with mist. Watch for fungal diseases.',
    },
  ];

  for (const rule of cropRulesData) {
    const cropId = createdCrops[rule.crop];
    if (!cropId) continue;

    for (const region of rule.regions) {
      await prisma.cropRule.upsert({
        where: {
          seasonId_region_cropId: {
            seasonId: rule.season,
            region,
            cropId,
          },
        },
        update: {},
        create: {
          seasonId: rule.season,
          region,
          cropId,
          recommended: true,
          riskLevel: rule.risk as 'LOW' | 'MEDIUM' | 'HIGH',
          notes: rule.notes,
        },
      });
    }
  }
  console.log('✅ Crop rules created for all regions and seasons');

  // Create sample farmer profile
  const profile = await prisma.farmerProfile.upsert({
    where: { userId: farmer.id },
    update: {},
    create: {
      userId: farmer.id,
      region: 'Eastern',
      district: 'Kayonza',
      sector: 'Mukarange',
      farmSizeHa: 2.5,
      irrigationType: 'RAINFED',
      gpsLat: -1.8667,
      gpsLon: 30.5833,
    },
  });
  console.log('✅ Sample farmer profile created');

  // Create sample plots
  await prisma.plot.upsert({
    where: { id: 'sample-plot-1' },
    update: {},
    create: {
      id: 'sample-plot-1',
      profileId: profile.id,
      areaHa: 1.5,
      soilType: 'Clay loam',
      lastCrop: 'Maize',
    },
  });

  await prisma.plot.upsert({
    where: { id: 'sample-plot-2' },
    update: {},
    create: {
      id: 'sample-plot-2',
      profileId: profile.id,
      areaHa: 1.0,
      soilType: 'Sandy loam',
      lastCrop: 'Beans',
    },
  });
  console.log('✅ Sample plots created');

  // Create a sample advisory
  await prisma.advisory.upsert({
    where: { id: 'sample-advisory-1' },
    update: {},
    create: {
      id: 'sample-advisory-1',
      adminUserId: admin.id,
      type: 'PEST',
      title: 'Fall Armyworm Alert - Eastern Province',
      content:
        'Fall armyworm infestations have been reported in Eastern Province. Monitor your maize crops closely and apply recommended pesticides if more than 5 larvae are found per plant. Contact your local agronomist for assistance.',
      region: 'Eastern',
    },
  });

  await prisma.advisory.upsert({
    where: { id: 'sample-advisory-2' },
    update: {},
    create: {
      id: 'sample-advisory-2',
      adminUserId: admin.id,
      type: 'BEST_PRACTICE',
      title: 'Soil Conservation Tips',
      content:
        'With the rainy season approaching, ensure your fields have proper terracing and mulching to prevent soil erosion. Plant cover crops on fallow land.',
      region: null, // All regions
    },
  });
  console.log('✅ Sample advisories created');

  console.log('\n🎉 Database seeding completed!');
  console.log('\n📋 Test credentials:');
  console.log('   Admin: admin@rwandafarm.rw / admin123');
  console.log('   Farmer: farmer@test.rw / farmer123');
  console.log('   Investor: investor@test.rw / investor123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
