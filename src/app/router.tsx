import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { LandingPage } from '../pages/LandingPage';
import { CarsPage } from '../pages/CarsPage';
import { CarDetailsPage } from '../pages/CarDetailsPage';
import { ComparePage } from '../pages/ComparePage';
import { SignInPage } from '../pages/SignInPage';
import { SignUpPage } from '../pages/SignUpPage';
import { ReservePage } from '../pages/ReservePage';
import { ReservationConfirmationPage } from '../pages/ReservationConfirmationPage';
import { SellPage } from '../pages/SellPage';
import { TestDrivePage } from '../pages/TestDrivePage';
import { BookingConfirmationPage } from '../pages/BookingConfirmationPage';
import { BuyerDashboardPage } from '../pages/BuyerDashboardPage';
import { MyReservationsPage } from '../pages/MyReservationsPage';
import { LoanCalculatorPage } from '../pages/LoanCalculatorPage';
import { ContactPage } from '../pages/ContactPage';
import { NotFoundPage } from '../pages/NotFoundPage';

// Admin Pages
import { AdminLayout } from '../pages/admin/AdminLayout';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminCarsPage } from '../pages/admin/AdminCarsPage';
import { AdminReservationsPage } from '../pages/admin/AdminReservationsPage';
import { AdminConsignmentsPage } from '../pages/admin/AdminConsignmentsPage';
import { AdminTestDrivesPage } from '../pages/admin/AdminTestDrivesPage';
import { AdminInquiriesPage } from '../pages/admin/AdminInquiriesPage';
import { AdminReviewsPage } from '../pages/admin/AdminReviewsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'cars', element: <CarsPage /> },
      { path: 'cars/:id', element: <CarDetailsPage /> },
      { path: 'compare', element: <ComparePage /> },
      { path: 'reserve', element: <ReservePage /> },
      { path: 'reservation-confirmation', element: <ReservationConfirmationPage /> },
      { path: 'sell', element: <SellPage /> },
      { path: 'test-drive', element: <TestDrivePage /> },
      { path: 'booking-confirmation', element: <BookingConfirmationPage /> },
      { path: 'buyer-dashboard', element: <BuyerDashboardPage /> },
      { path: 'my-reservations', element: <MyReservationsPage /> },
      { path: 'loan-calculator', element: <LoanCalculatorPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: '404', element: <NotFoundPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/signin',
    element: <SignInPage />,
  },
  {
    path: '/signup',
    element: <SignUpPage />,
  },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'inventory', element: <AdminCarsPage /> },
      { path: 'reservations', element: <AdminReservationsPage /> },
      { path: 'consignments', element: <AdminConsignmentsPage /> },
      { path: 'test-drives', element: <AdminTestDrivesPage /> },
      { path: 'messages', element: <AdminInquiriesPage /> },
      { path: 'reviews', element: <AdminReviewsPage /> },
    ],
  },
]);

