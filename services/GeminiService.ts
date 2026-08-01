import { GoogleGenerativeAI } from '@google/generative-ai';
import { fileWalker } from './FileWalker';
import log from 'electron-log';
import path from 'path';

export class GeminiService {
  private modelName = 'gemini-3.5-flash';

  private getGenAI(apiKey: string): GoogleGenerativeAI {
    if (!apiKey) {
      throw new Error('Gemini API key is not configured in Settings.');
    }
    return new GoogleGenerativeAI(apiKey);
  }

  async generateReportStream(
    folderPath: string,
    modelName: string | undefined,
    systemPrompt: string,
    apiKey: string,
    onChunk: (chunk: string) => void
  ): Promise<string> {
    const genAI = this.getGenAI(apiKey);
    const targetModel = modelName || this.modelName;
    
    log.info(`[GeminiService] Starting streaming generation for ${folderPath} using ${targetModel}`);

    const files = fileWalker.walkDirectory(folderPath);
    if (files.length === 0) {
      throw new Error('No source code files were found in the selected folder.');
    }

    try {
      const fileContext = fileWalker.buildContext(folderPath, 100000);
      const model = genAI.getGenerativeModel({
        model: targetModel,
        systemInstruction: systemPrompt
      });

      const prompt = `Below, you are provided with the text contents of the project source files. Using ONLY this provided file contents, write a comprehensive project report in Markdown format.\n\nProject Files Context:\n\n${fileContext}`;

      const result = await model.generateContentStream(prompt);
      let fullResponse = '';

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        fullResponse += chunkText;
        onChunk(chunkText);
      }

      return fullResponse;
    } catch (err: unknown) {
      const error = err as Error;
      log.error('[GeminiService] Error during streaming generation:', error.message);
      throw error;
    }
  }

  async explainFile(filePath: string, fileContent: string, apiKey: string): Promise<string> {
    const genAI = this.getGenAI(apiKey);
    
    try {
      const model = genAI.getGenerativeModel({ model: this.modelName });
      const prompt = `Please provide a detailed code explanation and analysis for the file: "${path.basename(filePath)}".
Explain what the file does, its role in the overall project architecture, list its primary classes, and describe the key functions and imports.
Format your response in clean Markdown with clear headings. Do not include vague summaries.

File Content:
\`\`\`
${fileContent}
\`\`\`
`;
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err: unknown) {
      const error = err as Error;
      log.error('[GeminiService] explainFile failed:', error.message);
      throw error;
    }
  }
}

export const geminiService = new GeminiService();
