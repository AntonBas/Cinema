# Features

What each type of user can do. Back to the [README](../README.md).

## Roles

| Role | What they can do |
| :--- | :--- |
| **User** | Browse movies, book and pay for tickets, request refunds, manage their account |
| **Cashier** | Check tickets at the entrance, look up bookings and refunds, view users and their bonus balances, verify birth dates |
| **Content Manager** | Manage movies, genres, cast, halls, the schedule and promotions |
| **Admin** | Everything above, plus ticket types, bonus rules, user roles, blocking and the audit log |

---

## For visitors

### Account

- Sign up with email or sign in with Google.
- Email sign-up must be confirmed with a link before the first sign-in.
- New users get a bonus card and a welcome bonus. With email sign-up, this happens after the confirmation.
- Passwords are 8–32 characters long.
- A forgotten password can be reset by email. If the email is not confirmed yet, a new confirmation link is sent instead.

### Home page and movies

- **Now Showing**, **Coming Soon** and **Last Chance** blocks, six movies each.
- Special offers: claim a promotion once and get bonus points.
- Each movie page shows the description, duration, age rating, genres, cast, a trailer link and sessions by date. Tickets for upcoming movies can be booked in advance.

![Home page](images/homepage.webp)

![Movie page](images/moviepage.webp)

### Schedule

- All sessions across all movies and halls.
- A calendar marks the days that have sessions.
- Search by movie title. The calendar then shows only the days for that movie.

![Schedule](images/schedulepage.webp)

### Booking

1. **Pick seats** on the hall map (Standard, VIP and Couple seats). A selected seat is held for 5 minutes, so nobody else can take it.
2. **Choose a ticket type** for each seat. The price updates right away.
3. **Use bonus points** to get a discount, within the limits set by the admin.
4. **Confirm the booking.** The seats are now reserved for 20 minutes while you pay. Up to 10 seats fit in one booking.
5. **Pay by card** on the LiqPay payment page.
6. **Get your tickets** by email and in **My Tickets**. Each ticket has a QR code, and bonus points are added for the purchase.

Booking closes 30 minutes before the session starts.

![Booking](images/bookingprocess.webp)

### Refunds

You can return a ticket from **My Tickets**. Before you confirm, you see how much you will get back. The amount is recalculated when you submit, so it can be lower if a time limit from the table passes.

| Time left before the session | Money returned |
| :--- | :--- |
| 48 hours or more | 100% |
| 24–48 hours | 85% |
| 2–24 hours | 50% |
| Less than 2 hours | No refund |

- The money goes back to the card used for payment.
- Spent bonus points come back in the same proportion, and points earned for that ticket are taken back.
- If the cinema cancels a session, all its active tickets are refunded in full automatically.

The same rules are shown on the `/refund-policy` page.

![My tickets, QR code and refund dialog](images/tickets.webp)

### My account

- **Profile:** name, birth date, phone and city. Changing a verified birth date removes the verification, which is needed for the birthday bonus.
- **My Tickets:** All, Active, Used, Refunded and Expired tabs.
- **My Bonus:** balance, limits and the full history.
- **Security:** change the password or email. A new email must be confirmed with a link. Changing or resetting the password cancels a pending email change.

![My account](images/myaccount.webp)

---

## For staff

The admin panel has a section for each task: movies, schedule, halls, users, bookings, refunds, bonus rules, promotions, ticket types and the audit log.

![Admin panel](images/adminpanel.webp)

### Cashier

- Scanning the QR code on a ticket opens its page with all the details.
- The **Validate Ticket** button marks the ticket as used.
- A ticket is accepted from 1 hour before the session starts until 2 hours after the start. It cannot be used twice, and it is rejected while its refund is being processed.

![Cashier ticket page](images/cashier.png)

### Movies, genres and people

- Add, edit and delete movies, genres, actors, directors and screenwriters.
- Items that are still in use cannot be deleted.
- A movie moves from *upcoming* to *current* to *archived* automatically.

### Halls and schedule

- A visual editor for the hall: add, move, disable or delete seats and change their type.
- Row and seat numbers are assigned automatically.
- The layout and seat types cannot be changed while the hall has upcoming sessions.
- Seats that already have tickets cannot be moved or deleted. A hall that has any sessions cannot be deleted.
- Two sessions cannot overlap in the same hall.
- Session statuses update automatically.

### Users (Admin and Cashier)

- Search and filter users, and open a user's bookings, refunds and bonus history.
- Cashiers can verify birth dates. Only admins can change roles or block accounts.
- Admins cannot change their own role or block themselves, and the last admin cannot lose the admin role.

### Bookings and refunds (Admin and Cashier)

- **Bookings:** search by booking number, email, movie or LiqPay order ID, and see payment details.
- **Refunds:** search by booking or refund number, email, ticket code or LiqPay order ID, and find refunds that are stuck or were rejected.

### Ticket types, promotions and bonuses

- **Ticket types** (Admin): name, category, price multiplier, age limits and required documents.
- **Promotions** (Admin and Content Manager): bonus offers with start and end dates.
- **Bonus rules** (Admin):

| Rule | Meaning | Default |
| :--- | :--- | :--- |
| Welcome bonus | Points after confirming the email | 150 |
| Birthday bonus | Points on a verified birthday | 200 |
| Booking spend | How many points can be used in one booking | 100–1000, at most 50% of the price |
| Payment accrual | Share of a purchase returned as points | 5% |

### Audit log (Admin)

Shows who changed what and when, with filters, search and the full history of any single item.
