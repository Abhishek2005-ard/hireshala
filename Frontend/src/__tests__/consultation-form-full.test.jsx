import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../services/candidate/careerGuidanceApi", () => ({
  createConsultationDetails: vi.fn(),
  createPaymentOrder: vi.fn(),
  verifyPayment: vi.fn(),
}));

vi.mock("../utils/helper/loadRazorpay", () => ({
  loadRazorpay: vi.fn(() => Promise.resolve(true)),
}));

import ConsultationForm from "../pages/Candidate/CareerGuidance/Components/ConsultationForm";
import {
  createConsultationDetails,
  createPaymentOrder,
  verifyPayment,
} from "../services/candidate/careerGuidanceApi";
import { loadRazorpay } from "../utils/helper/loadRazorpay";

const fillValidForm = () => {
  fireEvent.change(screen.getByLabelText(/full name/i), {
    target: { name: "fullName", value: "John Doe" },
  });
  fireEvent.change(screen.getByLabelText(/mobile number/i), {
    target: { name: "mobile", value: "9876543210" },
  });
  fireEvent.change(screen.getByLabelText(/email address/i), {
    target: { name: "email", value: "john@example.com" },
  });
  fireEvent.change(screen.getByLabelText(/tell us about your goals/i), {
    target: { name: "goals", value: "Looking for career transition advice." },
  });
};

describe("ConsultationForm full coverage", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.Razorpay = undefined;
    HTMLDialogElement.prototype.showModal = vi.fn(function () {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function () {
      this.removeAttribute("open");
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("validates details and completes the payment flow", async () => {
    const selectedPlan = {
      planId: "oneMonth",
      name: "One Month",
      price: "₹349",
      priceAmount: 349,
    };
    const onSuccess = vi.fn().mockResolvedValue(undefined);
    createConsultationDetails.mockResolvedValue({
      success: true,
      data: { data: { _id: "c123" } },
    });
    createPaymentOrder.mockResolvedValue({
      success: true,
      data: { data: { id: "order_123", amount: 34900, currency: "INR", keyId: "rzp_test" } },
    });
    verifyPayment.mockResolvedValue({ success: true });

    let razorpayOptions;
    const razorpayOpen = vi.fn();
    const razorpayOn = vi.fn();
    window.Razorpay = vi.fn(function (options) {
      razorpayOptions = options;
      this.open = razorpayOpen;
      this.on = razorpayOn;
    });

    render(<ConsultationForm selectedPlan={selectedPlan} onSuccess={onSuccess} />);

    const submitButton = screen.getByRole("button", { name: /proceed to payment/i });
    fireEvent.click(submitButton);
    expect(await screen.findByText(/full name is required/i)).toBeInTheDocument();

    fillValidForm();
    fireEvent.click(submitButton);

    await waitFor(() => expect(razorpayOpen).toHaveBeenCalled());
    expect(loadRazorpay).toHaveBeenCalled();
    expect(createConsultationDetails).toHaveBeenCalledWith({
      fullName: "John Doe",
      mobileNumber: "9876543210",
      emailAddress: "john@example.com",
      goalsAndChallenges: "Looking for career transition advice.",
    });
    // The price the candidate was looking at is sent along, so the server can refuse a stale one.
    expect(createPaymentOrder).toHaveBeenCalledWith("c123", "oneMonth", 349);

    const failedHandler = razorpayOn.mock.calls.find(
      ([eventName]) => eventName === "payment.failed",
    )[1];
    act(() => failedHandler({ error: { description: "Card declined" } }));
    expect(screen.getByRole("alert")).toHaveTextContent("Card declined");

    act(() => razorpayOptions.handler({
      razorpay_order_id: "order_123",
      razorpay_payment_id: "payment_123",
      razorpay_signature: "signature",
    }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    const cancelEvent = new Event("cancel", { cancelable: true });
    fireEvent(screen.getByRole("dialog"), cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);
    razorpayOptions.modal.ondismiss();
    await waitFor(() => expect(verifyPayment).toHaveBeenCalledWith({
      razorpay_order_id: "order_123",
      razorpay_payment_id: "payment_123",
      razorpay_signature: "signature",
    }), { timeout: 3000 });
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(
      "/student/career-support/dashboard",
      { replace: true },
    ));
    expect(onSuccess).toHaveBeenCalled();
  });

  it("rejects invalid email and mobile input", () => {
    render(<ConsultationForm />);
    const phoneInput = screen.getByLabelText(/mobile number/i);
    fireEvent.change(phoneInput, { target: { name: "mobile", value: "123" } });
    expect(phoneInput.value).toBe("");

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { name: "email", value: "invalid-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: /proceed to payment/i }));
    expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
  });

  it("requires a selected plan before starting payment", async () => {
    render(<ConsultationForm />);
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: /proceed to payment/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/select an available/i);
    expect(createConsultationDetails).not.toHaveBeenCalled();
  });

  it.each([
    ["payment SDK failure", () => loadRazorpay.mockResolvedValueOnce(false), /could not load the payment window/i],
    ["consultation save failure", () => {
      createConsultationDetails.mockResolvedValueOnce({ success: false, message: "Save failed" });
    }, "Save failed"],
    ["missing consultation reference", () => {
      createConsultationDetails.mockResolvedValueOnce({ success: true, data: { data: {} } });
    }, /consultation reference/i],
    ["payment order failure", () => {
      createConsultationDetails.mockResolvedValueOnce({ success: true, data: { data: { _id: "c123" } } });
      createPaymentOrder.mockResolvedValueOnce({ success: false, message: "Order failed" });
    }, "Order failed"],
    ["missing order id", () => {
      createConsultationDetails.mockResolvedValueOnce({ success: true, data: { data: { _id: "c123" } } });
      createPaymentOrder.mockResolvedValueOnce({ success: true, data: { data: { keyId: "rzp_test" } } });
    }, /payment order/i],
    ["missing payment key", () => {
      vi.stubEnv("VITE_RAZORPAY_KEY_ID", "");
      createConsultationDetails.mockResolvedValueOnce({ success: true, data: { data: { _id: "c123" } } });
      createPaymentOrder.mockResolvedValueOnce({ success: true, data: { data: { id: "order_1" } } });
    }, /razorpay is not configured/i],
    ["missing checkout", () => {
      createConsultationDetails.mockResolvedValueOnce({ success: true, data: { data: { _id: "c123" } } });
      createPaymentOrder.mockResolvedValueOnce({
        success: true,
        data: { data: { id: "order_1", keyId: "rzp_test" } },
      });
    }, /checkout did not load/i],
  ])("shows an explicit message for %s", async (_scenario, configure, expectedMessage) => {
    configure();
    if (_scenario === "missing checkout") {
      window.Razorpay = undefined;
    }

    render(<ConsultationForm selectedPlan={{ planId: "oneMonth", name: "One Month" }} />);
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: /proceed to payment/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(expectedMessage);
  });

  describe("when the admin changed the price after the page loaded", () => {
    const stalePlan = { planId: "oneMonth", name: "One Month", price: "₹299", priceAmount: 299 };

    beforeEach(() => {
      createConsultationDetails.mockResolvedValue({
        success: true,
        data: { data: { _id: "c123" } },
      });
      window.Razorpay = vi.fn(function () {
        this.open = vi.fn();
        this.on = vi.fn();
      });
    });

    it("shows the new price message, refreshes the plans and starts no payment", async () => {
      const onPriceChanged = vi.fn();
      createPaymentOrder.mockResolvedValue({
        success: false,
        message: "The price of this plan has changed to ₹349. Please review the new price and try again.",
        error: { code: "PRICE_CHANGED" },
      });

      render(<ConsultationForm selectedPlan={stalePlan} onPriceChanged={onPriceChanged} />);
      fillValidForm();
      fireEvent.click(screen.getByRole("button", { name: /proceed to payment/i }));

      expect(await screen.findByRole("alert")).toHaveTextContent(/changed to ₹349/i);
      expect(onPriceChanged).toHaveBeenCalledTimes(1);
      expect(window.Razorpay).not.toHaveBeenCalled();
    });

    it("does not refresh the plans for any other payment error", async () => {
      const onPriceChanged = vi.fn();
      createPaymentOrder.mockResolvedValue({
        success: false,
        message: "Selected Career Support plan is unavailable.",
        error: { code: "NO_CODE" },
      });

      render(<ConsultationForm selectedPlan={stalePlan} onPriceChanged={onPriceChanged} />);
      fillValidForm();
      fireEvent.click(screen.getByRole("button", { name: /proceed to payment/i }));

      expect(await screen.findByRole("alert")).toHaveTextContent(/unavailable/i);
      expect(onPriceChanged).not.toHaveBeenCalled();
    });

    it("still shows the message when the page gave no refresh callback", async () => {
      createPaymentOrder.mockResolvedValue({
        success: false,
        message: "The price of this plan has changed to ₹349.",
        error: { code: "PRICE_CHANGED" },
      });

      render(<ConsultationForm selectedPlan={stalePlan} />);
      fillValidForm();
      fireEvent.click(screen.getByRole("button", { name: /proceed to payment/i }));

      expect(await screen.findByRole("alert")).toHaveTextContent(/changed to ₹349/i);
    });
  });

  it("reports failed payment verification", async () => {
    createConsultationDetails.mockResolvedValue({
      success: true,
      data: { data: { _id: "c123" } },
    });
    createPaymentOrder.mockResolvedValue({
      success: true,
      data: { data: { id: "order_123", amount: 34900, currency: "INR", keyId: "rzp_test" } },
    });
    verifyPayment.mockResolvedValue({ success: false, message: "Verification failed" });

    let razorpayOptions;
    window.Razorpay = vi.fn(function (options) {
      razorpayOptions = options;
      this.open = vi.fn();
      this.on = vi.fn();
    });
    render(<ConsultationForm selectedPlan={{ planId: "oneMonth", name: "One Month" }} />);
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: /proceed to payment/i }));
    await waitFor(() => expect(razorpayOptions).toBeDefined());

    act(() => razorpayOptions.handler({
      razorpay_order_id: "order_123",
      razorpay_payment_id: "payment_123",
      razorpay_signature: "signature",
    }));
    expect(await screen.findByText(/career guidance session booked/i)).toBeInTheDocument();
    expect(await screen.findByRole("alert", {}, { timeout: 3000 })).toHaveTextContent(
      "Verification failed",
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
