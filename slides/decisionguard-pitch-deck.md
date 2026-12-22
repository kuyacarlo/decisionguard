---
marp: true
theme: decisionguard
paginate: false
size: 16:9
html: true
---


<!-- NOTE: Cover. Logo with wordmark. The narrator names the product and the category. -->

<div class="slide logo-slide">
  <div class="cover-lockup"><img src="assets/logos/decisionguard-mark.png" alt="DecisionGuard"><span class="wordmark">Decision<span>Guard</span></span></div>
</div>

---

<!-- NOTE: Thesis. The tension: a written decision exists, and the next ticket contradicts it. -->

<div class="slide">
  <h1 class="thesis">The team already said no.<br>The next ticket says <span class="accent">yes</span>.</h1>
  <p class="sub">Decisions live in Confluence. Work happens in Jira.</p>
</div>

---

<!-- NOTE: The concrete scene. ADR-001 and MOBL-59, four days apart. -->

<div class="slide">
  <h1 class="statement"><span class="accent">4 days</span> after the decision,<br>the ticket says the <span class="accent">opposite</span>.</h1>
  <p class="statement-sub">ADR-001, Dec 6: reject stateless tokens for auditability. MOBL-59, Dec 10: switch service tokens to stateless JWTs.</p>
</div>

---

<!-- NOTE: Four failures. The surfaces never connect, so drift ships. -->

<div class="slide">
  <div class="fail-grid">
    <div class="fail-item">Decisions in Confluence</div>
    <div class="fail-item">Work in Jira</div>
    <div class="fail-item">Agents read the ticket</div>
    <div class="fail-item">Nobody reads the ADR</div>
  </div>
</div>

---

<!-- NOTE: Logo reprise. A beat before the solution. -->

<div class="slide logo-slide">
  <div class="cover-lockup"><img src="assets/logos/decisionguard-mark.png" alt="DecisionGuard"><span class="wordmark">Decision<span>Guard</span></span></div>
</div>

---

<!-- NOTE: Solution. Three surfaces: on the ticket, in Rovo Chat, at code time. -->

<div class="slide">
  <div class="eq">
    <div class="eq-terms">
      <span class="eq-term">Decision Ledger</span>
      <span class="eq-op">+</span>
      <span class="eq-term">Decision Archaeologist</span>
      <span class="eq-op">+</span>
      <span class="eq-term">Drift Gate</span>
    </div>
    <div class="eq-result"><span class="op">=</span>decisions enforced.</div>
  </div>
</div>

---

<!-- NOTE: Live product and value. MOBL-59 is flagged against ADR-001; one click creates MOBL-69. -->

<div class="slide">
  <div class="start-grid">
    <div class="start-copy">
      <h2 class="start-title">START HERE: MOBL-59</h2>
      <div class="start-lines">
        <p class="start-line"><strong>Contradicts ADR-001.</strong> Cited source, owner, date.</p>
        <p class="start-line">High confidence. Owner JC Santos.</p>
        <p class="start-line">One click creates review task MOBL-69.</p>
      </div>
    </div>
    <div class="shot-frame"><img src="assets/img/dg-panel.png" alt="Decision Ledger flagging MOBL-59 against ADR-001"></div>
  </div>
</div>

---

<!-- NOTE: How it works. Four surfaces: on the ticket, in Rovo Chat, at code time. -->

<div class="slide">
  <div class="how-arch">
    <div class="how-col">
      <div class="how-top">Read</div>
      <p class="how-bottom">Jira and Confluence, every call as the user.</p>
    </div>
    <div class="how-col">
      <div class="how-top">Match</div>
      <p class="how-bottom">ADR terms, links, and labels. Zero LLM in the flag path.</p>
    </div>
    <div class="how-col">
      <div class="how-top">Explain</div>
      <p class="how-bottom">Rovo cites ADR-001, its date, owner, and relation.</p>
    </div>
    <div class="how-col">
      <div class="how-top">Act</div>
      <p class="how-bottom">A human click creates the review task. The only write.</p>
    </div>
  </div>
</div>

---

<!-- NOTE: Agent positioning. Decision Archaeologist with the decision-archaeology skill. Cited, never invented. -->

<div class="slide center">
  <h2 class="agent-title">The agent cites ADR-001, or refuses to answer.</h2>
  <div class="shot-frame agent-shot"><img src="assets/img/dg-agent.png" alt="Decision Archaeologist answering in Rovo Chat"></div>
</div>

---

<!-- NOTE: Stats and proposed impact. No test counts, no vanity proof. -->

<div class="slide">
  <h1 class="statement">4 days silent.<br>1 click <span class="accent">to catch it</span>.</h1>
  <p class="statement-sub">0 LLM in the flag path · drift surfaces on the ticket before code is written — measured by time-to-detection and review tasks traced to a decision.</p>
</div>

---

<!-- NOTE: Closing. Callback to the opening line. -->

<div class="slide center">
  <h1 class="close-line">The team already said no.<br>Now the ticket <span class="accent">knows</span>.</h1>
  <p class="close-tag">Decisions, enforced.</p>
</div>

---

<!-- NOTE: Logo close. Thank you. -->

<div class="slide logo-slide">
  <div class="cover-lockup"><img src="assets/logos/decisionguard-mark.png" alt="DecisionGuard"><span class="wordmark">Decision<span>Guard</span></span></div>
</div>
