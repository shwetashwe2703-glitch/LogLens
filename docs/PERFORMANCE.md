# LogLens Performance Note

## Large File Processing

LogLens is designed to process large Apache and Nginx log files without loading the entire file into memory.

A web server log can potentially contain hundreds of megabytes or even gigabytes of data. Loading the complete file into RAM would increase memory usage and could cause the application to become slow or crash.

To avoid this problem, LogLens uses a streaming architecture.

## Streaming Architecture

The backend uses Node.js `fs.createReadStream()` to read the uploaded log file as a stream.

The `readline` module processes the stream line-by-line.

The processing flow is:

```text
Uploaded .log file
        |
        v
fs.createReadStream()
        |
        v
readline
        |
        v
Parse one log line
        |
        v
Threat Detection
        |
        v
Update Aggregated Results
        |
        v
Discard Processed Line
        |
        v
Read Next Line