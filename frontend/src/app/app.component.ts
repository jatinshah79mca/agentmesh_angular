
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Agent, AgentReply, AgentService, WorkflowReply } from './agent.service_bak';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <main class="shell">
    <header class="top">
      <div class="brand"><div class="logo">✳</div><div><h1>AgentMesh</h1><p>INTEROPERABLE AI AGENT NETWORK</p></div></div>
      <a href="/agent-network.json" target="_blank">Network manifest ↗</a>
    </header>

    <section class="hero">
      <div><span class="eyebrow">AUTONOMOUS COLLABORATION</span><h2>One task.<br><em>Many minds.</em></h2>
      <p>Discover specialist agents, delegate work and combine their contributions into one result.</p></div>
      <div class="network-art"><div class="orbit o1"></div><div class="orbit o2"></div><span class="core">AI</span>
        <i class="node n1">R</i><i class="node n2">C</i><i class="node n3">T</i><i class="node n4">P</i></div>
    </section>

    <div class="error" *ngIf="error">{{error}}</div>

    <section class="section">
      <div class="section-head"><div><span class="eyebrow">01 / DISCOVERY</span><h3>Available agents</h3></div><span class="count">{{agents.length}} registered</span></div>
      <div class="agent-grid">
        <article class="agent" *ngFor="let agent of agents; let i = index">
          <div class="agent-top"><span class="agent-icon" [class]="'agent-icon c'+(i%4)">{{agent.name.slice(0,1)}}</span><span class="online">● READY</span></div>
          <h4>{{agent.name}}</h4><p>{{agent.description}}</p>
          <div class="tags"><span *ngFor="let cap of agent.capabilities">{{cap}}</span></div>
          <small>Demo trust signal: {{agent.demo_trust_score ?? '—'}}/100</small>
          <button class="verify" type="button" (click)="verify(agent.id)">Check identity signal</button>
        </article>
      </div>
    </section>

    <section class="work-grid">
      <article class="panel">
        <span class="eyebrow">02 / DIRECT MESSAGE</span><h3>Talk to an agent</h3>
        <label for="agentSelect">Choose agent</label>
        <select id="agentSelect" [(ngModel)]="selectedAgent">
          <option *ngFor="let agent of agents" [value]="agent.id">{{agent.name}}</option>
        </select>
        <div class="chat"><p *ngFor="let line of chat">{{line}}</p><p class="muted" *ngIf="busy">Agent is thinking…</p></div>
        <form (ngSubmit)="sendMessage()" class="composer">
          <input name="message" [(ngModel)]="message" placeholder="Ask this agent something…" required>
          <button [disabled]="busy || !message.trim()">Send ↗</button>
        </form>
      </article>
      <article class="panel">
        <span class="eyebrow">03 / ORCHESTRATION</span><h3>Collaborate across agents</h3>
        <p class="sub">Send one task to every specialist and review their individual contributions.</p>
        <form (ngSubmit)="runNetwork()">
          <textarea name="task" [(ngModel)]="task" placeholder="Example: Help me plan a secure launch for a small online store. Identify workstreams, compare options and highlight risks." required></textarea>
          <button class="wide" [disabled]="busy || !task.trim()">{{busy ? 'Working…' : 'Run multi-agent workflow ↗'}}</button>
        </form>
        <div class="final" *ngIf="workflow">
          <b>Combined result</b><p>{{workflow.final_response}}</p>
        </div>
        <div class="result" *ngFor="let item of workflow?.agent_results">
          <b>{{item.agent_name}}</b><p>{{item.response}}</p>
        </div>
      </article>
    </section>
    <footer><span>AGENTMESH · ANGULAR STARTER</span><span><a href="/runtime.js" target="_blank">Browser runtime</a> · <a href="http://localhost:8000/docs" target="_blank">API docs</a></span></footer>
  </main>`
})
export class AppComponent implements OnInit {
  private api = inject(AgentService);
  agents: Agent[] = [];
  selectedAgent = '';
  message = '';
  task = '';
  chat = ['Welcome to AgentMesh. Ask one agent or run a collaborative task across the network.'];
  workflow: WorkflowReply | null = null;
  busy = false;
  error = '';

  ngOnInit(): void {
    this.api.discover().subscribe({
      next: data => { this.agents = data.agents; this.selectedAgent = this.agents[0]?.id ?? ''; },
      error: () => this.error = 'Cannot reach the API. Start the FastAPI backend on port 8000.'
    });
  }
  sendMessage(): void {
    const text = this.message.trim();
    if (!text || !this.selectedAgent) return;
    this.chat = [...this.chat, `You: ${text}`]; this.message = ''; this.busy = true; this.error = '';
    this.api.communicate(this.selectedAgent, text).subscribe({
      next: (reply: AgentReply) => { this.chat = [...this.chat, `${reply.agent_name}: ${reply.response}`]; this.busy = false; },
      error: err => { this.error = err?.error?.detail || 'Message request failed.'; this.busy = false; }
    });
  }
  runNetwork(): void {
    const text = this.task.trim();
    if (!text) return;
    this.busy = true; this.error = ''; this.workflow = null;
    this.api.orchestrate(text).subscribe({
      next: result => { this.workflow = result; this.busy = false; },
      error: err => { this.error = err?.error?.detail || 'Workflow request failed.'; this.busy = false; }
    });
  }
  verify(agentId: string): void {
    this.api.verify(agentId).subscribe({
      next: result => this.chat = [...this.chat, `Trust check — ${agentId}: ${result.verified ? 'listed in local manifest' : 'not verified'}, demo score ${result.trust_score}/100. ${result.reason}`],
      error: () => this.error = 'Identity check failed.'
    });
  }
}
