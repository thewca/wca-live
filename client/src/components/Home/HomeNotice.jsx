import { Box, Link, Typography, useTheme } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

function HomeNotice() {
  const dark = useTheme().palette.mode === "dark";
  const px = { xs: 2.5, sm: 3.5 };

  return (
    <Box
      role="note"
      sx={{
        maxWidth: 680,
        mx: "auto",
        borderRadius: 1,
        overflow: "hidden",
        bgcolor: dark ? "#1c4678" : "#d3e4f8",
      }}
    >
      <Box sx={{ px, py: { xs: 2.5, sm: 3 } }}>
        <Typography
          component="h2"
          sx={{
            fontSize: 18,
            fontWeight: 500,
            lineHeight: 1.4,
            textWrap: "balance",
          }}
        >
          The WCA is moving to a new results capture system.
        </Typography>
        <Typography
          variant="body2"
          sx={{ mt: 1.5, lineHeight: 1.6, textWrap: "pretty" }}
        >
          WCA Live no longer lists all current competitions or recent records.
          Please see the new live results homepage for the full list of live
          competitions and the most recent records. WCA Live will remain
          available through early 2027. WST will give advance notice before WCA
          Live is fully replaced.
        </Typography>
      </Box>
      <Link
        href="https://www.worldcubeassociation.org/competitions/live"
        variant="body2"
        underline="hover"
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          minHeight: 56,
          px,
          py: 1.5,
          fontWeight: 500,
          bgcolor: dark ? "#275892" : "#bcd6f3",
          color: dark ? "common.white" : "#0d47a1",
          outlineOffset: -4,
        }}
      >
        Live results homepage
        <ArrowForwardIcon sx={{ fontSize: 18 }} />
      </Link>
    </Box>
  );
}

export default HomeNotice;
