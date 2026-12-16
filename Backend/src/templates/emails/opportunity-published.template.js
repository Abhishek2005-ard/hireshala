import { escapeHtml, safeEmailUrl } from "../../utils/html.util.js";

const opportunityPublishedTemplate = (
  opportunity = {},
  firstName = "there",
) => {
  const {
    title = "New Opportunity",
    location = {},
    workMode = "",
    employmentType = "",
    experience = "",
    companyId,
    opportunityType = "Opportunity",
  } = opportunity;

  /* -------------------------------------------------------------------------- */
  /*                              Company Name                                  */
  /* -------------------------------------------------------------------------- */

  const companyName =
    companyId?.organizationName || companyId?.name || "HireShala";

  /* -------------------------------------------------------------------------- */
  /*                                Location                                    */
  /* -------------------------------------------------------------------------- */

  const locationText =
    typeof location === "string"
      ? location
      : [location?.city, location?.state, location?.country]
          .filter(Boolean)
          .join(", ") || "Location not specified";
  /* -------------------------------------------------------------------------- */
  /*                             Opportunity Type                               */
  /* -------------------------------------------------------------------------- */

  const isInternship = String(opportunityType).toLowerCase() === "internship";

  const typeLabel = isInternship ? "Internship" : "Job";

  /* -------------------------------------------------------------------------- */
  /*                              Experience                                     */
  /* -------------------------------------------------------------------------- */

  const experienceText = experience ? experience : "";

  /* -------------------------------------------------------------------------- */
  /*                            Secondary Details                               */
  /* -------------------------------------------------------------------------- */

  const secondaryDetails = isInternship
    ? "Internship"
    : experienceText || employmentType || "";

  /* -------------------------------------------------------------------------- */
  /*                              Frontend URL                                  */
  /* -------------------------------------------------------------------------- */

  const rawBaseUrl = String(process.env.FRONTEND_URL || "").replace(/\/+$/, "");
  const opportunityUrl = safeEmailUrl(
    rawBaseUrl ? `${rawBaseUrl}/opportunities` : "",
    "#",
  );

  /* -------------------------------------------------------------------------- */
  /*                                Email                                       */
  /* -------------------------------------------------------------------------- */

  return {
    subject: "New Job & Internship Opportunities on HireShala",

    html: `
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  />

  <title>New Job & Internship Opportunities</title>
</head>

<body
  style="
    margin: 0;
    padding: 0;
    background-color: #f5f7fa;
    font-family: Arial, Helvetica, sans-serif;
    color: #202124;
  "
>

  <!-- Outer Container -->
  <table
    width="100%"
    cellpadding="0"
    cellspacing="0"
    border="0"
    style="
      background-color: #f5f7fa;
      padding: 30px 15px;
    "
  >
    <tr>
      <td align="center">

        <!-- Main Email Container -->
        <table
          width="600"
          cellpadding="0"
          cellspacing="0"
          border="0"
          style="
            width: 100%;
            max-width: 600px;
            background-color: #ffffff;
            border: 1px solid #e5e7eb;
            border-radius: 10px;
          "
        >

          <!-- Header -->
          <tr>
            <td
              style="
                padding: 24px 30px;
                border-bottom: 1px solid #eeeeee;
              "
            >

              <div
                style="
                  font-size: 20px;
                  line-height: 28px;
                  font-weight: 700;
                  color: #202124;
                "
              >
                HireShala
              </div>

            </td>
          </tr>


          <!-- Main Content -->
          <tr>
            <td
              style="
                padding: 30px;
              "
            >

              <!-- Greeting -->
              <p
                style="
                  margin: 0 0 20px;
                  font-size: 15px;
                  line-height: 22px;
                  color: #202124;
                "
              >
                Hi ${escapeHtml(firstName)},
              </p>


              <!-- Intro -->
              <p
                style="
                  margin: 0 0 24px;
                  font-size: 14px;
                  line-height: 22px;
                  color: #5f6368;
                "
              >
                We've found a new
                ${escapeHtml(typeLabel.toLowerCase())}
                opportunity that may be a good match for your profile.
              </p>


              <!-- Section Heading -->
              <div
                style="
                  margin-bottom: 16px;
                  font-size: 16px;
                  line-height: 22px;
                  font-weight: 700;
                  color: #1f3b64;
                "
              >
                New Opportunities
              </div>


              <!-- Opportunity Card -->
              <table
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width: 100%;
                  border-top: 1px solid #e5e7eb;
                "
              >
                <tr>
                  <td
                    style="
                      padding: 18px 0;
                    "
                  >

                    <!-- Title -->
                    <div
                      style="
                        margin-bottom: 5px;
                        font-size: 15px;
                        line-height: 21px;
                        font-weight: 700;
                        color: #294a73;
                      "
                    >
                      ${escapeHtml(title)}
                    </div>


                    <!-- Company -->
                    <div
                      style="
                        margin-bottom: 7px;
                        font-size: 13px;
                        line-height: 19px;
                        color: #4b5563;
                      "
                    >
                      ${escapeHtml(companyName)}
                    </div>


                    <!-- Location + Meta -->
                    <div
                      style="
                        font-size: 12px;
                        line-height: 18px;
                        color: #6b7280;
                      "
                    >
                      ${escapeHtml(locationText)}
                      ${
                        secondaryDetails
                          ? ` &nbsp;·&nbsp; ${escapeHtml(secondaryDetails)}`
                          : ""
                      }
                    </div>

                  </td>
                </tr>
              </table>


              <!-- CTA -->
              <table
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
              >
                <tr>
                  <td
                    align="left"
                    style="
                      padding-top: 12px;
                      padding-bottom: 20px;
                    "
                  >

                    <a
                      href="${escapeHtml(opportunityUrl)}"
                      style="
                        display: inline-block;
                        padding: 10px 18px;
                        background-color: #0b57d0;
                        color: #ffffff;
                        text-decoration: none;
                        font-size: 13px;
                        line-height: 18px;
                        font-weight: 600;
                        border-radius: 5px;
                      "
                    >
                      View All Opportunities
                    </a>

                  </td>
                </tr>
              </table>


              <!-- Login Message -->
              <p
                style="
                  margin: 0 0 24px;
                  font-size: 11px;
                  line-height: 18px;
                  color: #80868b;
                "
              >
                Log in to your HireShala account to view more details
                and apply.
              </p>


              <!-- Closing -->
              <p
                style="
                  margin: 0;
                  font-size: 12px;
                  line-height: 19px;
                  color: #5f6368;
                "
              >
                Best regards,
              </p>

              <p
                style="
                  margin: 2px 0 0;
                  font-size: 12px;
                  line-height: 19px;
                  font-weight: 700;
                  color: #202124;
                "
              >
                Team HireShala
              </p>

              <p
                style="
                  margin: 0;
                  font-size: 11px;
                  line-height: 17px;
                  font-style: italic;
                  color: #9aa0a6;
                "
              >
                Recruit. Connect. Grow.
              </p>

            </td>
          </tr>


          <!-- Preference Footer -->
          <tr>
            <td
              style="
                padding: 16px 30px;
                border-top: 1px solid #eeeeee;
              "
            >

              <p
                style="
                  margin: 0;
                  font-size: 10px;
                  line-height: 16px;
                  color: #9aa0a6;
                "
              >
                You're receiving this email because you've enabled
                Jobs &amp; Internships notifications in your HireShala
                email preferences.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`,

    /* ------------------------------------------------------------------------ */
    /*                              Plain Text                                  */
    /* ------------------------------------------------------------------------ */

    text: `
Hi ${firstName},

We've found a new ${typeLabel.toLowerCase()} opportunity that may be a good match for your profile.

New Opportunities

${title}
${companyName}
${locationText}${secondaryDetails ? ` · ${secondaryDetails}` : ""}

View All Opportunities:
${opportunityUrl}

Log in to your HireShala account to view more details and apply.

Best regards,
Team HireShala
Recruit. Connect. Grow.

You're receiving this email because you've enabled Jobs & Internships notifications in your HireShala email preferences.
`,
  };
};

export default opportunityPublishedTemplate;
