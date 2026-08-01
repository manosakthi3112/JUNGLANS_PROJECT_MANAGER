import axios from 'axios';
import { fileWalker } from './FileWalker';
import log from 'electron-log';
import path from 'path';

export class OpenRouterService {
  async generateReportStream(
    folderPath: string,
    modelName: string,
    systemPrompt: string,
    apiKey: string,
    onChunk: (chunk: string) => void
  ): Promise<string> {
    if (!apiKey) {
      throw new Error('OpenRouter API key is not configured in Settings.');
    }

    log.info(`[OpenRouterService] Starting generation for ${folderPath} using ${modelName}`);

    const files = fileWalker.walkDirectory(folderPath);
    if (files.length === 0) {
      throw new Error('No source code files were found in the selected folder.');
    }

    try {
      const fileContext = fileWalker.buildContext(folderPath, 100000);
      const prompt = `Below, you are provided with the text contents of the project source files. Using ONLY this provided file contents, write a comprehensive project report in Markdown format.\n\nProject Files Context:\n\n${fileContext}`;

      const response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: modelName,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ],
          stream: true,
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://github.com/manosakthi/project-manager', // OpenRouter required headers
            'X-Title': 'Junglans Project Manager',
            'Content-Type': 'application/json'
          },
          responseType: 'stream',
        }
      );

      let fullResponse = '';

      return new Promise((resolve, reject) => {
        response.data.on('data', (chunk: Buffer) => {
          const lines = chunk.toString().split('\n').filter(line => line.trim() !== '');
          for (const line of lines) {
            if (line.replace(/^data: /, '') === '[DONE]') {
              continue;
            }
            if (line.startsWith('data: ')) {
              try {
                const parsed = JSON.parse(line.replace(/^data: /, ''));
                if (parsed.choices?.[0]?.delta?.content) {
                  const content = parsed.choices[0].delta.content;
                  fullResponse += content;
                  onChunk(content);
                }
              } catch (e) {
                // Ignore parse errors on partial chunks
              }
            }
          }
        });

        response.data.on('end', () => {
          resolve(fullResponse);
        });

        response.data.on('error', (err: Error) => {
          log.error('[OpenRouterService] Stream error:', err.message);
          reject(err);
        });
      });
    } catch (err: unknown) {
      const error = err as Error;
      log.error('[OpenRouterService] Error during generation:', error.message);
      throw error;
    }
  }

  async explainFile(filePath: string, fileContent: string, apiKey: string): Promise<string> {
    if (!apiKey) {
      throw new Error('OpenRouter API key is not configured in Settings.');
    }

    try {
      const prompt = `Please provide a detailed code explanation and analysis for the file: "${path.basename(filePath)}".
Explain what the file does, its role in the overall project architecture, list its primary classes, and describe the key functions and imports.
Format your response in clean Markdown with clear headings. Do not include vague summaries.

File Content:
\`\`\`
${fileContent}
\`\`\`
`;
      const response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: 'openai/gpt-4o-mini', // Default fast model for explanation
          messages: [
            { role: 'user', content: prompt }
          ]
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://github.com/manosakthi/project-manager',
            'X-Title': 'Junglans Project Manager',
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.choices[0].message.content;
    } catch (err: unknown) {
      const error = err as Error;
      log.error('[OpenRouterService] explainFile failed:', error.message);
      throw error;
    }
  }
}

export const openRouterService = new OpenRouterService();
