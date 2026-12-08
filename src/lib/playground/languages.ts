export type CodeLanguage = "c" | "cpp" | "java" | "python" | "javascript";

export interface LanguageConfig {
  id: CodeLanguage;
  label: string;
  monacoLanguage: string;
  extension: string;
  judge0Id: number;
  starterTemplate: string;
}

export const SUPPORTED_LANGUAGES: Record<CodeLanguage, LanguageConfig> = {
  c: {
    id: "c",
    label: "C (GCC)",
    monacoLanguage: "c",
    extension: ".c",
    judge0Id: 50,
    starterTemplate: `#include <stdio.h>

int main(void) {
    printf("Hello, Clarity!\\n");
    return 0;
}
`,
  },
  cpp: {
    id: "cpp",
    label: "C++ (G++)",
    monacoLanguage: "cpp",
    extension: ".cpp",
    judge0Id: 54,
    starterTemplate: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, Clarity!" << endl;
    return 0;
}
`,
  },
  java: {
    id: "java",
    label: "Java (OpenJDK)",
    monacoLanguage: "java",
    extension: ".java",
    judge0Id: 62,
    starterTemplate: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Clarity!");
    }
}
`,
  },
  python: {
    id: "python",
    label: "Python 3",
    monacoLanguage: "python",
    extension: ".py",
    judge0Id: 71,
    starterTemplate: `print("Hello, Clarity!")
`,
  },
  javascript: {
    id: "javascript",
    label: "JavaScript (Node.js)",
    monacoLanguage: "javascript",
    extension: ".js",
    judge0Id: 63,
    starterTemplate: `console.log("Hello, Clarity!");
`,
  },
};

export const LANGUAGE_LIST: LanguageConfig[] = Object.values(SUPPORTED_LANGUAGES);
