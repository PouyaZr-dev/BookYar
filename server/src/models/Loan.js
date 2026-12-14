import mongoose from "mongoose";

const loanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },

    type: { type: String, enum: ["physical", "digital"], default: "physical" },

    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    returnDate: { type: Date },

    status: {
      type: String,
      enum: ["borrowed", "return_requested", "returned", "overdue"],
      default: "borrowed",
    },

    returnRequestedAt: { type: Date },
    renewCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

loanSchema.index({ user: 1, status: 1 });
loanSchema.index({ book: 1, status: 1 });
loanSchema.index({ status: 1, dueDate: 1 });

export const Loan = mongoose.model("Loan", loanSchema);
