"use client";
import { useState } from "react";
import { Arrow } from "../ui/Nav";
import { budgets, spaceTypes } from "@/lib/enquiries";

export function Enquiry() {
  const [status, set] = useState("idle");
  return (
    <section className="enquiry" id="enquire">
      <div>
        <p className="eyebrow">Project enquiries</p>
        <h2>
          Let’s design
          <br />
          <em>your workplace.</em>
        </h2>
      </div>
      {status === "done" ? (
        <div className="fade-in" role="status">
          <h3>Thank you for the brief.</h3>
          <p>Your project enquiry has been recorded.</p>
          <button className="text-link" onClick={() => set("idle")}>
            Start another enquiry <Arrow />
          </button>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const body = new FormData(e.currentTarget);
            set("sending");
            try {
              const response = await fetch("/api/enquiries", { method: "POST", body });
              set(response.ok ? "done" : "error");
            } catch {
              set("error");
            }
          }}
        >
          <label>
            Name
            <input required name="name" autoComplete="name" maxLength={120} pattern=".*\S.*" />
          </label>
          <label>
            Email
            <input required type="email" name="email" autoComplete="email" maxLength={254} />
          </label>
          <label>
            Project type
            <select name="type" defaultValue="" required>
              <option value="" disabled>
                Select a space
              </option>
              {spaceTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label>
            Budget range
            <select name="budget" defaultValue="" required>
              <option value="" disabled>
                Select a range
              </option>
              {budgets.map((budget) => (
                <option key={budget}>{budget}</option>
              ))}
            </select>
          </label>
          <label className="full">
            Project brief
            <textarea
              name="message"
              required
              maxLength={3000}
              placeholder="Location, floor area, team size and timeline"
              rows={3}
            />
          </label>
          <button className="pill fill" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send enquiry"} <Arrow turn={-45} />
          </button>
          {status === "error" && (
            <p role="alert">Check your details and try again. Your brief is still here.</p>
          )}
        </form>
      )}
    </section>
  );
}
