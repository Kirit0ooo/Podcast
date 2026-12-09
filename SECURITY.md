# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x     | :white_check_mark: |

## Reporting a Vulnerability

We take the security of this project seriously. If you believe you have found a security vulnerability, please report it responsibly.

### How to Report

Please report security vulnerabilities by opening an issue in this repository. We ask that you:

1. **Do not** disclose the vulnerability publicly until we have had a chance to address it
2. **Do not** create a pull request for security fixes (unless you can provide a well-tested fix with clear explanation)
3. Include any relevant information that helps us understand and reproduce the issue

### Response Timeline

We aim to:
- Acknowledge your report within 48 hours
- Provide a more detailed response within 7 days
- Update the advisory once a fix has been deployed

## Security Considerations

This is a static HTML/JavaScript application with no backend. Security considerations include:

- **Content Security**: Episode audio URLs are embedded in the HTML. Be cautious when adding new episodes.
- **No user input**: The application does not accept user input, reducing XSS attack surface
- **No authentication**: This is a public-facing client-side application
- **Embedded data**: All episode data is static; there is no dynamic data fetching

## Common Vulnerabilities

### Cross-Site Scripting (XSS)
This application does not render user-provided content. All episode data is embedded in the source.

### Audio File Sources
Audio files are loaded from external sources. We recommend vetting audio file hosts for their security practices.

## Thanks

Thank you to everyone who reports security issues and helps make this project safer for everyone.