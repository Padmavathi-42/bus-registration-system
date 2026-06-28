import bcrypt from 'bcryptjs';
import { db } from './models/index.js';

export const seedDatabase = async () => {
  try {
    // 1. Seed Admin Coordinator
    const admins = await db.find('User', { role: 'admin' });
    if (admins.length === 0) {
      console.log('Seeding default admin coordinator account...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      
      await db.create('User', {
        name: 'RTC Bus Coordinator',
        rollNumber: 'RTCADMIN01',
        email: 'admin@college.edu',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('✅ Default Admin created: admin@college.edu / admin123');
    } else {
      console.log('Admin account already exists.');
    }

    // 2. Seed Default Routes
    const routes = await db.find('Route', { active: true });
    if (routes.length === 0) {
      console.log('Seeding default college bus routes...');
      
      const defaultRoutes = [
        // Long-distance routes
        { 
          routeName: 'Srikakulam', 
          type: 'long-distance', 
          stops: ['Tagarapuvalasa Bypass', 'Pydibhimavaram Junction', 'Srikakulam RTC Complex'], 
          ticketPrice: 240, 
          departureTime: '15:30', 
          totalSeats: 50, 
          availableSeats: 50,
          active: true
        },
        { 
          routeName: 'Vizianagaram', 
          type: 'long-distance', 
          stops: ['Anandapuram', 'Jonnada', 'Vizianagaram RTC Complex'], 
          ticketPrice: 140, 
          departureTime: '16:00', 
          totalSeats: 50, 
          availableSeats: 50,
          active: true
        },
        { 
          routeName: 'Vizag (Visakhapatnam)', 
          type: 'long-distance', 
          stops: ['Madhurawada Car Shed', 'Hanumanthawaka', 'Visakhapatnam RTC Complex'], 
          ticketPrice: 180, 
          departureTime: '15:45', 
          totalSeats: 60, 
          availableSeats: 60,
          active: true
        },
        { 
          routeName: 'Anantapuram', 
          type: 'long-distance', 
          stops: ['Kadiri Bypass', 'Dharmavaram Junction', 'Anantapuram Town'], 
          ticketPrice: 650, 
          departureTime: '13:30', 
          totalSeats: 40, 
          availableSeats: 40,
          active: true
        },
        
        // Short-distance routes
        { 
          routeName: 'Vijayawada', 
          type: 'short-distance', 
          stops: ['Eluru Bypass', 'Hanuman Junction', 'Vijayawada Benz Circle'], 
          ticketPrice: 110, 
          departureTime: '17:00', 
          totalSeats: 55, 
          availableSeats: 55,
          active: true
        },
        { 
          routeName: 'Ongole', 
          type: 'short-distance', 
          stops: ['Chilakaluripet', 'Addanki', 'Ongole Bus Depot'], 
          ticketPrice: 150, 
          departureTime: '16:30', 
          totalSeats: 50, 
          availableSeats: 50,
          active: true
        },
        { 
          routeName: 'Guntur', 
          type: 'short-distance', 
          stops: ['Mangalagiri Bypass', 'Guntur Lodge Center'], 
          ticketPrice: 90, 
          departureTime: '17:15', 
          totalSeats: 55, 
          availableSeats: 55,
          active: true
        },
        { 
          routeName: 'Rajahmundry', 
          type: 'short-distance', 
          stops: ['Ravulapalem', 'Diwancheruvu', 'Rajahmundry Bridge Center'], 
          ticketPrice: 200, 
          departureTime: '16:15', 
          totalSeats: 45, 
          availableSeats: 45,
          active: true
        }
      ];

      for (const route of defaultRoutes) {
        await db.create('Route', route);
      }
      console.log('✅ Default routes seeded successfully.');
    } else {
      console.log('Routes already exist, skipping route seeding.');
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
};
