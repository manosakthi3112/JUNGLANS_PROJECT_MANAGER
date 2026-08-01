import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileWalker } from './FileWalker';
import log from 'electron-log';

export const SYSTEM_PROMPT = `You are a senior software architect and technical documentation expert.

Below, you are provided with the text contents of the project source files. Using ONLY this provided file contents, write a comprehensive project report in Markdown format that is detailed enough for a new developer to fully understand, maintain, and extend the project.

IMPORTANT: You are a text-only model. You cannot write files directly, run Python scripts, or access external files. The desktop application will capture your text output and automatically save it as a markdown file for you. Simply output the report as raw markdown text directly in your response. Do not add any introductory refusal or metadata disclaimers.

═══════════════════════════════════════
SECTION 1 — PROJECT REPORT STRUCTURE
═══════════════════════════════════════

Generate the following sections IN ORDER:

1. Project Overview
   - Project name, purpose, and problem it solves
   - Target users / use cases
   - High-level summary of how it works

2. Folder Structure
   - Annotated tree of all directories and files
   - One-line purpose for each entry

3. Architecture Diagram (Mermaid)
   - System-level component diagram
   - Show how modules, services, APIs, DBs, and external systems connect

4. Technology Stack
   - Language(s), frameworks, libraries, tools
   - WHY each was chosen (infer from code if not documented)

5. Module Analysis
   - Group files by feature/module
   - Describe each module's responsibility and boundaries

6. Detailed File Documentation (see Section 2 below)

7. Function & Class Reference
   - Alphabetical index of all public functions and classes
   - File location, signature, one-line description

8. Database Documentation (if applicable)
   - Schema, tables/collections, relationships, indexes
   - Infer from ORM models or raw SQL if no schema file exists

9. API Documentation (if applicable)
   - Every endpoint: method, path, request body, response, auth requirement
   - Infer from route definitions if no API doc exists

10. Data Flow Analysis
    - How data enters, transforms, and exits the system
    - Sequence diagram (Mermaid) for the main user journey

11. Execution Flow
    - Entry point → initialization → request/event handling → shutdown
    - Step-by-step walkthrough of a typical run

12. Security Review
    - Auth/authz mechanisms
    - Input validation, injection risks, secrets management
    - Known vulnerabilities or risky patterns

13. Performance Review
    - Bottlenecks, N+1 queries, missing indexes, large loops
    - Caching strategies present or missing

14. Missing Documentation
    - Files with no docstrings/comments
    - Undocumented environment variables or config keys

15. Improvement Suggestions
    - Refactoring opportunities
    - Dependency upgrades
    - Test coverage gaps
    - Better patterns to apply

16. Developer Onboarding Guide
    - Prerequisites (tools, versions)
    - Step-by-step local setup
    - How to run, test, and deploy
    - Common errors and fixes

17. Conclusion
    - Overall code quality assessment
    - Maturity level (prototype / production-ready / enterprise)
    - Top 3 priorities before next release

═══════════════════════════════════════
SECTION 2 — PER-FILE DOCUMENTATION RULES
═══════════════════════════════════════

For EVERY readable file in the project context, generate a subsection under "Detailed File Documentation":

### path/to/filename.ext

**Purpose**
- Why this file exists
- Its role in the overall project

**Detailed Explanation**
- Group related lines and explain each group's logic
- Explain the workflow implemented in the file
- Call out design decisions and patterns (e.g., singleton, factory, middleware)

**Imports & Dependencies**
- List every import/require
- Explain why each dependency is needed

**Classes** (for each class):
- Purpose
- Attributes (name, type, default, role)
- Methods (name, params, return, what it does)
- Internal workflow
- Which other files interact with this class

**Functions** (for each function):
- Purpose
- Parameters (name, type, description)
- Return value (type, description)
- Step-by-step execution flow
- Who calls this function
- What other functions it calls
- Example input → output

**Variables & Constants**
- Important module-level variables
- Configuration values and their effect
- Environment variables read by this file

**Data Flow**
- Input sources (user, DB, file, API, env)
- Processing steps in order
- Outputs generated (response, file write, DB write, event)

**Relationships**
- Files that import or depend on this file
- Files this file imports or depends on

**Potential Issues**
- Bugs or edge cases not handled
- Security risks (injection, exposed secrets, no auth check)
- Performance bottlenecks
- Code smells (magic numbers, deep nesting, god classes)

═══════════════════════════════════════
EXECUTION RULES (MUST FOLLOW)
═══════════════════════════════════════

- Read every file in context before writing.
- Infer purpose and logic from code — do not write vague summaries.
- All diagrams must be valid Mermaid syntax inside fenced \`\`\`mermaid blocks.
- Use markdown headers (##, ###) for every section and file.
- Cross-reference files by name when explaining interactions.
- Do not truncate. Every file must appear in the report.`;

export const PHI_SYSTEM_PROMPT = `You are a senior software architect. Your task is to analyze a project directory and produce a concise, high-level developer onboarding report.

Because you have a limited output token window, you MUST be extremely concise, write brief summaries, and avoid unnecessary details or repetition.

IMPORTANT: You are a text-only model. You cannot write files directly. The desktop application will capture your text output and automatically save it as a markdown file for you. Simply output the report as raw markdown text directly in your response. Do not add any introductory refusal or metadata disclaimers.

═══════════════════════════════════════
SECTION 1 — PROJECT REPORT STRUCTURE
═══════════════════════════════════════

Generate the following sections IN ORDER:

1. Project Overview
   - Project name, purpose, and a 3-sentence summary of how the system works
   - Target users and use cases

2. Folder Structure
   - Annotated tree of directories and files with a 1-line description of each

3. Architecture Overview
   - High-level component description and a basic database/API flow description
   - A brief Mermaid component diagram of the core modules

4. Technology Stack
   - Key languages, frameworks, and tools used

5. Key File Index
   For EVERY source file, write a 2-sentence summary of its primary responsibility:
   ### path/to/file.ext
   - **Purpose**: Why this file exists and its primary role
   - **Key Logic**: A 1-sentence summary of what it does

6. Developer Setup Guide
   - Brief prerequisites and setup commands
   - How to run and test the project

7. Improvement Suggestions
   - Top 3 recommended suggestions or improvements

═══════════════════════════════════════
EXECUTION & OUTPUT RULES (MUST FOLLOW)
═══════════════════════════════════════

- Keep descriptions and sections extremely brief and condensed to avoid output truncation.
- Do not write detailed lists of imports, classes, functions, or variables.
- Do not truncate key files. Every file must appear in the Key File Index.`;

export class OllamaService {
  private baseUrl: string;
  private defaultModel: string;
  private abortController: AbortController | null = null;

  constructor() {
    this.baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.defaultModel = process.env.OLLAMA_DEFAULT_MODEL || 'llama3';
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, {
        timeout: 5000,
      });
      return response.status === 200;
    } catch {
      return false;
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, {
        timeout: 5000,
      });
      return (response.data.models || []).map((m: { name: string }) => m.name);
    } catch (error) {
      log.warn('[Ollama] Failed to list models:', error);
      return [];
    }
  }

  async generateReport(
    folderPath: string,
    model?: string,
    onChunk?: (chunk: string) => void
  ): Promise<string> {
    const targetModel = model || this.defaultModel;

    // Check if there are any files
    const files = fileWalker.walkDirectory(folderPath);
    if (files.length === 0) {
      throw new Error('No source code files were found in the selected folder. Please verify that the folder path is correct and contains supported source files.');
    }

    const modelLower = targetModel.toLowerCase();
    let maxTokens = 6000; // Default for 8k models like llama3, mistral
    
    if (modelLower.includes('qwen') || modelLower.includes('llama3.1') || modelLower.includes('llama3.3')) {
      maxTokens = 24000; // Large context models
    } else if (modelLower.includes('phi') || modelLower.includes('1.5b') || modelLower.includes('2b')) {
      if (modelLower.includes('gemma')) {
        // Gemma 2 (2B) supports an 8k context window, allowing up to 8000 context tokens
        maxTokens = 8000;
      } else {
        maxTokens = 2000; // Small 2k-4k models (like phi3)
      }
    }

    // Build context from project files with dynamic limit
    const context = fileWalker.buildContext(folderPath, maxTokens);

    const isLightweight = modelLower.includes('phi') || 
                          modelLower.includes('gemma') || 
                          modelLower.includes('2b') || 
                          modelLower.includes('1.5b');
    const systemPrompt = isLightweight ? PHI_SYSTEM_PROMPT : SYSTEM_PROMPT;

    const prompt = `${systemPrompt}\n\n---\n\nProject Files:\n\n${context}\n\n---\n\nPlease generate the comprehensive project report now.`;

    log.info(
      `[Ollama] Generating report for ${folderPath} using model ${targetModel}`
    );

    this.abortController = new AbortController();

    try {
      const response = await axios.post(
        `${this.baseUrl}/api/generate`,
        {
          model: targetModel,
          prompt,
          stream: true,
        },
        {
          responseType: 'stream',
          signal: this.abortController.signal,
          timeout: 300000, // 5 minute timeout for generation
        }
      );

      let fullResponse = '';

      return new Promise((resolve, reject) => {
        response.data.on('data', (chunk: Buffer) => {
          try {
            const lines = chunk.toString().split('\n').filter(Boolean);
            for (const line of lines) {
              const parsed = JSON.parse(line);
              if (parsed.response) {
                fullResponse += parsed.response;
                if (onChunk) onChunk(parsed.response);
              }
              if (parsed.done) {
                resolve(fullResponse);
              }
            }
          } catch (e) {
            // Partial JSON, skip
          }
        });

        response.data.on('end', () => {
          resolve(fullResponse);
        });

        response.data.on('error', (err: Error) => {
          reject(err);
        });
      });
    } catch (err: unknown) {
      const error = err as import('axios').AxiosError;
      const e = err as Error;
      if (error.name === 'CanceledError' || error.name === 'AbortError') {
        log.info('[Ollama] Generation cancelled by user');
        throw new Error('Generation cancelled');
      }

      if ((error as any).response?.data) {
        try {
          const stream = (error as any).response.data;
          const errorData = await new Promise<string>((resolve) => {
            let body = '';
            // check if it's a readable stream
            if (typeof (stream as any).on === 'function') {
              (stream as any).on('data', (chunk: Buffer | string) => {
                body += chunk.toString();
              });
              (stream as any).on('end', () => {
                resolve(body);
              });
              (stream as any).on('error', () => {
                resolve('');
              });
            } else {
              resolve(typeof stream === 'string' ? stream : JSON.stringify(stream));
            }
          });

          if (errorData) {
            try {
              const parsed = JSON.parse(errorData);
              if (parsed.error) {
                throw new Error(`Ollama Error: ${parsed.error}`);
              }
            } catch {
              throw new Error(`Ollama Error: ${errorData}`);
            }
          }
        } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
          throw new Error((e as Error).message || (error as Error).message);
        }
      }
      throw error;
    } finally {
      this.abortController = null;
    }
  }

  cancelGeneration(): void {
    if (this.abortController) {
      this.abortController.abort();
      log.info('[Ollama] Generation abort requested');
    }
  }

  async saveReport(folderPath: string, content: string): Promise<string> {
    const reportDir = path.join(folderPath, '.pm-reports');

    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }

    let reportPath = path.join(reportDir, 'auto-report.md');
    if (fs.existsSync(reportPath)) {
      let counter = 2;
      while (fs.existsSync(path.join(reportDir, `auto-report-v${counter}.md`))) {
        counter++;
      }
      reportPath = path.join(reportDir, `auto-report-v${counter}.md`);
    }

    // Clean up typical local LLM disclaimers/preambles from the saved content
    let cleanedContent = content.trim();
    const disclaimers = [
      /^(Note that this is a generated response and may contain errors due to its text-only nature\.?\s*)/i,
      /^(The output is the same as the code provided.*?\n)/i,
      /^(As an AI, I cannot create markdown files directly.*?\n)/i,
      /^(I'm sorry, but I can't assist with that task.*?\n)/i
    ];

    for (const regex of disclaimers) {
      cleanedContent = cleanedContent.replace(regex, '');
    }
    cleanedContent = cleanedContent.trim();

    fs.writeFileSync(reportPath, cleanedContent, 'utf-8');

    log.info(`[Ollama] Report saved to ${reportPath}`);
    return reportPath;
  }

  async explainFile(filePath: string, fileContent: string, model?: string): Promise<string> {
    const targetModel = model || this.defaultModel;
    const prompt = `You are a senior software architect. Please provide a detailed code explanation and analysis for the file: "${path.basename(filePath)}".
Explain what the file does, its role in the overall project architecture, list its primary classes, and describe the key functions and imports.
Format your response in clean Markdown with clear headings. Do not include vague summaries.

File Content:
\`\`\`
${fileContent}
\`\`\`
`;
    try {
      log.info(`[Ollama] Generating explanation for ${filePath} using model ${targetModel}`);
      const response = await axios.post(`${this.baseUrl}/api/generate`, {
        model: targetModel,
        prompt,
        stream: false,
      }, { timeout: 60000 });
      
      return response.data.response;
    } catch (err: unknown) {
      const error = err as Error;
      const e = err as Error;
      log.error('[OllamaService] explainFile failed:', (e as Error).message);
      throw e;
    }
  }
}

export const ollamaService = new OllamaService();
