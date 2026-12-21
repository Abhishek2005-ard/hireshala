const baseRefundData = [
    {
      user: "Aarav Sharma",
      email: "aarav.sharma@email.com",
      order: "Corporate Launchpad",
      amount: 25000,
      reason: "Course not as expected",
      date: "10 Aug 2026",
      time: "02:30 PM",
      status: "Pending",
    },
    {
      user: "Priya Singh",
      email: "priya.singh@email.com",
      order: "Internship Program",
      amount: 8000,
      reason: "Change of plans",
      date: "10 Aug 2026",
      time: "11:15 AM",
      status: "Pending",
    },
    {
      user: "Rohan Mehta",
      email: "rohan.mehta@email.com",
      order: "Career Guidance",
      amount: 1999,
      reason: "Duplicate payment",
      date: "09 Aug 2026",
      time: "09:45 PM",
      status: "Approved",
    },
    {
      user: "Sneha Iyer",
      email: "sneha.iyer@email.com",
      order: "Corporate Launchpad",
      amount: 25000,
      reason: "Not satisfied",
      date: "09 Aug 2026",
      time: "05:20 PM",
      status: "Approved",
    },
    {
      user: "Vikram Patel",
      email: "vikram.patel@email.com",
      order: "Internship Program",
      amount: 8000,
      reason: "Personal reasons",
      date: "08 Aug 2026",
      time: "03:10 PM",
      status: "Rejected",
    },
    {
      user: "Ananya Gupta",
      email: "ananya.gupta@email.com",
      order: "Career Guidance",
      amount: 1999,
      reason: "Found better option",
      date: "08 Aug 2026",
      time: "01:05 PM",
      status: "Rejected",
    },
    {
      user: "Karan Malhotra",
      email: "karan.malhotra@email.com",
      order: "Corporate Launchpad",
      amount: 25000,
      reason: "Financial issues",
      date: "07 Aug 2026",
      time: "10:30 AM",
      status: "Pending",
    },
  ];
  
  const refundData = Array.from({ length: 50 }, (_, index) => {
    const item = baseRefundData[index % baseRefundData.length];
  
    return {
      ...item,
      id: `REF${12345 - index}`,
      orderId: `ORD${98765 - index}`,
    };
  });
  
  export default refundData;